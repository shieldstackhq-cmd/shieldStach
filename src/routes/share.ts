// Public share-token page and PDF routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import crypto from "node:crypto";
import { buildPassportPdf } from "../lib/passport-pdf";

const router = new Hono();

function sha256(s: string): string {
  return crypto.createHash("sha256").update(s).digest("hex");
}

function parseFindings(raw: unknown): any[] {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch { // fail-open: ignore non-critical failure
      return [];
    }
  }
  return [];
}

async function buildSharePayload(sql: any, tenant: any, link: any) {
  // trust score
  const scanCountRows = await sql`SELECT COUNT(*)::int AS count FROM security_scans WHERE tenant_id = ${tenant.id}`;
  const scanCount = Number(scanCountRows[0]?.count || 0);
  let scanScore = 0;
  let latest: any = null;
  const sev = { critical: 0, high: 0, medium: 0, low: 0 };
  if (scanCount > 0) {
    const latestRows = await sql`SELECT status, findings, created_at FROM security_scans WHERE tenant_id = ${tenant.id} ORDER BY created_at DESC LIMIT 1`;
    if (latestRows.length > 0) {
      latest = latestRows[0];
      const parsed = parseFindings(latest.findings);
      for (const f of parsed) {
        const s = String(f?.severity || "").toLowerCase();
        if (s === "critical") sev.critical++;
        else if (s === "high") sev.high++;
        else if (s === "medium") sev.medium++;
        else if (s === "low") sev.low++;
      }
      scanScore = Math.max(0, 100 - sev.critical * 25 - sev.high * 15 - sev.medium * 8 - sev.low * 3);
    }
  }
  const answerRows = await sql`SELECT id FROM questionnaire_answers WHERE tenant_id = ${tenant.id}`;
  const answers = answerRows.length;
  const questionnaireScore = Math.min(100, answers * 20);
  const taskRows = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'done')::int AS done FROM compliance_tasks WHERE tenant_id = ${tenant.id}`;
  const tasksTotal = Number(taskRows[0]?.total || 0);
  const tasksDone = Number(taskRows[0]?.done || 0);
  const complianceScore = tasksTotal > 0 ? Math.round((tasksDone / tasksTotal) * 100) : 0;
  let remediationsTotal = 0;
  let remediationsApplied = 0;
  try {
    const remRows = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'applied')::int AS applied FROM remediation_proposals WHERE tenant_id = ${tenant.id}`;
    remediationsTotal = Number(remRows[0]?.total || 0);
    remediationsApplied = Number(remRows[0]?.applied || 0);
  } catch { /* table may not exist */ }
  const remediationScore = remediationsTotal > 0 ? Math.round((remediationsApplied / remediationsTotal) * 100) : 100;
  const overall = scanCount > 0 || answers > 0 || tasksTotal > 0
    ? Math.round((scanScore + questionnaireScore + complianceScore + remediationScore) / 4)
    : 0;

  // compliance pct per framework
  const fwPct = async (fw: string) => {
    const r = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'done')::int AS done FROM compliance_tasks WHERE tenant_id = ${tenant.id} AND framework = ${fw}`;
    const t = Number(r[0]?.total || 0);
    const d = Number(r[0]?.done || 0);
    return t > 0 ? Math.round((d / t) * 100) : 0;
  };
  const compliance = {
    soc2_pct: await fwPct("soc2"),
    iso27001_pct: await fwPct("iso27001"),
    pci_pct: await fwPct("pci"),
    nist_pct: await fwPct("nist"),
  };

  // approved questionnaire answers
  const approvedRows = await sql`
    SELECT question_text, answer_text FROM questionnaire_reviews
    WHERE tenant_id = ${tenant.id} AND status = 'approved'
    ORDER BY created_at DESC
  `;
  const approved = approvedRows.map((r: any) => ({ question: String(r.question_text || ""), answer: String(r.answer_text || "") }));

  // ai inventory
  const aiRows = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE 'PII' = ANY(data_classes))::int AS pii, COUNT(*) FILTER (WHERE has_human_review = false)::int AS no_hr, COUNT(*) FILTER (WHERE has_output_logging = false)::int AS no_log FROM ai_systems WHERE tenant_id = ${tenant.id}`;
  const ai = {
    total_systems: Number(aiRows[0]?.total || 0),
    systems_processing_pii: Number(aiRows[0]?.pii || 0),
    systems_without_human_review: Number(aiRows[0]?.no_hr || 0),
    systems_without_logging: Number(aiRows[0]?.no_log || 0),
  };

  const scanSummary = {
    status: latest?.status || "none",
    critical: sev.critical,
    high: sev.high,
    medium: sev.medium,
    low: sev.low,
    completed_at: latest?.created_at || null,
  };

  return {
    tenant: { name: tenant.name, slug: tenant.slug },
    generated_at: new Date().toISOString(),
    expires_at: link.expires_at,
    trust_score: { overall, breakdown: { scan: scanScore, questionnaire: questionnaireScore, compliance: complianceScore, remediation: remediationScore } },
    scan_summary: scanSummary,
    compliance,
    approved_questionnaire_answers: approved,
    ai_inventory: ai,
    disclaimer: "This package was generated by ShieldX from the tenant's stored evidence. It is not an audit opinion or a certification.",
  };
}

// GET /api/share/:token
router.get("/:token", async (c) => {
  const token = c.req.param("token");
  const ip = c.req.header("CF-Connecting-IP") || c.req.header("x-forwarded-for") || "";
  const ua = c.req.header("User-Agent") || "";
  const sql = neon((c.env as any).DATABASE_URL);

  const hash = sha256(token);
  const rows = await sql`
    SELECT sl.id, sl.tenant_id, sl.expires_at, sl.revoked_at, t.name, t.slug
    FROM share_links sl JOIN tenants t ON t.id = sl.tenant_id
    WHERE sl.token_hash = ${hash}
    LIMIT 1
  `;
  if (rows.length === 0) {
    return c.json({ error: "not_found", code: 404 }, 404);
  }
  const link = rows[0];
  // check revoked / expired
  if (link.revoked_at) {
    return c.json({ error: "not_found", code: 404 }, 404);
  }
  if (new Date(link.expires_at).getTime() < Date.now()) {
    return c.json({ error: "not_found", code: 404 }, 404);
  }

  // record view event
  try {
    await sql`INSERT INTO share_link_events (share_link_id, event, ip, user_agent) VALUES (${link.id}, 'viewed', ${ip}, ${ua})`;
  } catch { /* ignore */ }

  const tenant = { id: link.tenant_id, name: link.name, slug: link.slug };
  const payload = await buildSharePayload(sql, tenant, link);
  return c.json(payload);
});

// GET /api/share/:token/pdf
router.get("/:token/pdf", async (c) => {
  const token = c.req.param("token");
  const ip = c.req.header("CF-Connecting-IP") || c.req.header("x-forwarded-for") || "";
  const ua = c.req.header("User-Agent") || "";
  const sql = neon((c.env as any).DATABASE_URL);

  const hash = sha256(token);
  const rows = await sql`
    SELECT sl.id, sl.tenant_id, sl.expires_at, sl.revoked_at, t.name, t.slug
    FROM share_links sl JOIN tenants t ON t.id = sl.tenant_id
    WHERE sl.token_hash = ${hash}
    LIMIT 1
  `;
  if (rows.length === 0) {
    return c.json({ error: "not_found", code: 404 }, 404);
  }
  const link = rows[0];
  if (link.revoked_at) return c.json({ error: "not_found", code: 404 }, 404);
  if (new Date(link.expires_at).getTime() < Date.now()) return c.json({ error: "not_found", code: 404 }, 404);

  // record export event
  try {
    await sql`INSERT INTO share_link_events (share_link_id, event, ip, user_agent) VALUES (${link.id}, 'exported', ${ip}, ${ua})`;
  } catch { /* ignore */ }

  const tenant = { id: link.tenant_id, name: link.name, slug: link.slug };
  const payload = await buildSharePayload(sql, tenant, link);

  const date = new Date().toISOString().split("T")[0];
  const pdfBytes = buildPassportPdf(
    tenant.name,
    date,
    payload.trust_score.overall,
    payload.trust_score.breakdown,
    payload.scan_summary,
    { soc2_pct: payload.compliance.soc2_pct, gdpr_pct: 0, hipaa_pct: 0, pci_pct: payload.compliance.pci_pct, nist_pct: payload.compliance.nist_pct, iso27001_pct: payload.compliance.iso27001_pct },
    payload.ai_inventory,
    []
  );

  return new Response(pdfBytes as any, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="shieldx-share-${tenant.slug}.pdf"`,
    },
  });
});

export { router as shareRouter };
