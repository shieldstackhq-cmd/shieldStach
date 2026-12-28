// Trust passport route alias and export handling.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { verifyTokenPayload } from "../middleware/auth";
import { buildPassportPdf } from "../lib/passport-pdf";

const router = new Hono();

// GET /api/trust/passport/:slug - Trust Passport PDF
router.get("/:slug", async (c) => {
  const slug = c.req.param("slug");
  const sql = neon((c.env as any).DATABASE_URL);

  // First, find the tenant
  const tenantRows = await sql`SELECT id, name, slug, public_trust FROM tenants WHERE slug = ${slug} LIMIT 1`;
  if (tenantRows.length === 0) {
    return c.json({ error: "not_found", code: 404 }, 404);
  }
  const tenant = tenantRows[0];

  // Check access: authenticated tenant admin OR public_trust opt-in
  let allowed = false;
  const authHeader = c.req.header("authorization") || "";
  const token = authHeader.replace("Bearer ", "");
  if (token) {
    try {
      const payload = await verifyTokenPayload(token);
      if (payload && payload.tenantId === tenant.id.toString()) {
        allowed = true;
      }
    } catch { // fail-open: ignore non-critical failure
      // invalid token; fall through to public check
    }
  }

  // If not authenticated admin, check public_trust opt-in
  if (!allowed && tenant.public_trust !== true) {
    return c.json({ error: "not_found", code: 404 }, 404);
  }

  // Compute trust score
  const scoreData = await (async () => {
    // Reuse computeTrustScore logic
    const scanCountRows = await sql`SELECT COUNT(*)::int AS count FROM security_scans WHERE tenant_id = ${tenant.id}`;
    const scanCount = Number(scanCountRows[0]?.count || 0);
    let scanScore = 0;
    let latestFindings = { critical: 0, high: 0, medium: 0, low: 0 };

    if (scanCount > 0) {
      const latestRows = await sql`SELECT findings FROM security_scans WHERE tenant_id = ${tenant.id} ORDER BY created_at DESC LIMIT 1`;
      const findings = latestRows.length > 0 ? (latestRows[0].findings || []) : [];
      // parse findings string
      const parsed: any[] = Array.isArray(findings) ? findings : [];
      latestFindings = { critical: parsed.filter((f: any) => String(f?.severity || "").toLowerCase() === "critical").length, high: parsed.filter((f: any) => String(f?.severity || "").toLowerCase() === "high").length, medium: parsed.filter((f: any) => String(f?.severity || "").toLowerCase() === "medium").length, low: parsed.filter((f: any) => String(f?.severity || "").toLowerCase() === "low").length };
      const penalty = latestFindings.critical * 25 + latestFindings.high * 15 + latestFindings.medium * 8 + latestFindings.low * 3;
      scanScore = Math.max(0, 100 - penalty);
    }

    const answerRows = await sql`SELECT COUNT(*)::int AS count FROM questionnaire_answers WHERE tenant_id = ${tenant.id}`;
    const answers = Number(answerRows[0]?.count || 0);
    const questionnaireScore = Math.min(100, answers * 20);

    const taskRows = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'done')::int AS done FROM compliance_tasks WHERE tenant_id = ${tenant.id}`;
    const tasksTotal = Number(taskRows[0]?.total || 0);
    const tasksDone = Number(taskRows[0]?.done || 0);
    const complianceScore = tasksTotal > 0 ? Math.round((tasksDone / tasksTotal) * 100) : 0;

    let remediationsTotal = 0;
    let remediationsApplied = 0;
    let remediationsProposed = 0;
    try {
      const remRows = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'applied')::int AS applied, COUNT(*) FILTER (WHERE status = 'proposed')::int AS proposed FROM remediation_proposals WHERE tenant_id = ${tenant.id}`;
      remediationsTotal = Number(remRows[0]?.total || 0);
      remediationsApplied = Number(remRows[0]?.applied || 0);
      remediationsProposed = Number(remRows[0]?.proposed || 0);
    } catch { /* table may not exist */ }
    const remediationScore = remediationsTotal > 0 ? Math.round((remediationsApplied / remediationsTotal) * 100) : 100;

    const overall = scanCount > 0 || answers > 0 || tasksTotal > 0 ? Math.round((scanScore + questionnaireScore + complianceScore + remediationScore) / 4) : 0;

    return { overall, scanScore, questionnaireScore, complianceScore, remediationScore, latestFindings, answers, tasksTotal };
  })();

  // Latest scan summary
  const latestRows = await sql`SELECT status, findings, created_at FROM security_scans WHERE tenant_id = ${tenant.id} ORDER BY created_at DESC LIMIT 1`;
  const latest = latestRows[0];
  const sev = latest ? { critical: 0, high: 0, medium: 0, low: 0 } : { critical: 0, high: 0, medium: 0, low: 0 };
  const findingsArr = latest ? (latest.findings || []) : [];
  for (const f of findingsArr) {
    const s = String(f?.severity || "").toLowerCase();
    if (s === "critical") sev.critical++;
    else if (s === "high") sev.high++;
    else if (s === "medium") sev.medium++;
    else if (s === "low") sev.low++;
  }

  const complianceMap: any = { soc2_pct: 0, gdpr_pct: 0, hipaa_pct: 0, pci_pct: 0, nist_pct: 0, iso27001_pct: 0 };
  // compute compliance coverage from tasks
  const fwList = ["soc2", "gdpr", "hipaa"];
  for (const fw of fwList) {
    const rows = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'done')::int AS done FROM compliance_tasks WHERE tenant_id = ${tenant.id} AND framework = ${fw}`;
    const total = Number(rows[0]?.total || 0);
    const done = Number(rows[0]?.done || 0);
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    if (fw === "soc2") complianceMap.soc2_pct = pct;
    else if (fw === "gdpr") complianceMap.gdpr_pct = pct;
    else if (fw === "hipaa") complianceMap.hipaa_pct = pct;
  }

  // AI inventory count
  const aiRows = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE 'PII' = ANY(data_classes))::int AS pii, COUNT(*) FILTER (WHERE has_human_review = false)::int AS no_human_review FROM ai_systems WHERE tenant_id = ${tenant.id}`;
  const aiTotal = Number(aiRows[0]?.total || 0);
  const aiPii = Number(aiRows[0]?.pii || 0);
  const aiNoHumanReview = Number(aiRows[0]?.no_human_review || 0);

  // Top 5 trust events from last 30 days
  const eventRows = await sql`SELECT id, event_type, created_at FROM trust_events WHERE tenant_id = ${tenant.id} ORDER BY created_at DESC LIMIT 5`;
  const events = eventRows.map((e: any) => ({ id: e.id, event_type: e.event_type, created_at: e.created_at }));

  // Generated date
  const date = new Date().toISOString().split("T")[0];

  // Build PDF
  const pdfBytes = buildPassportPdf(
    tenant.name,
    date,
    scoreData.overall,
    {
      scan: scoreData.scanScore,
      questionnaire: scoreData.questionnaireScore,
      compliance: scoreData.complianceScore,
      remediation: scoreData.remediationScore,
    },
    {
      status: latest?.status || null,
      finding_counts: sev,
    },
    complianceMap,
    { total: aiTotal, pii: aiPii, no_human_review: aiNoHumanReview },
    events
  );

  return new Response(pdfBytes as any, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="shieldx-trust-passport-${tenant.slug}.pdf"`,
    },
  });
});

export { router as passportRouter };
