// Trust score compute, read, and explanation routes.
import { Hono } from "hono";
import type { Context } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware, requireScope } from "../../middleware/auth";
import { ensureV3Tables, computeTrustDelta } from "../../lib/trust-graph-v3";
import { recordTrustCenterViewed } from "../../lib/trust";
import type { RouteEnv } from "../../lib/types";
import { parseFindings, countSeverities, computeTrustScore } from "./_helpers";

const router = new Hono<RouteEnv>();

const computeScoreHandler = async (c: Context<RouteEnv>) => {
  const tenantId = c.get("tenantId");
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);

  // ---- scan component ----
  const scanCountRows = await sql`SELECT COUNT(*)::int AS count FROM security_scans WHERE tenant_id = ${tenantId}`;
  const scanCount = Number(scanCountRows[0]?.count || 0);
  let scanScore = 0;
  let scanInputs: Array<{ scan_id: string; critical: number; high: number; medium: number; low: number; findings_count: number }> = [];
  if (scanCount > 0) {
    const latestRows = await sql`SELECT id, findings FROM security_scans WHERE tenant_id = ${tenantId} ORDER BY created_at DESC LIMIT 1`;
    if (latestRows.length > 0) {
      const parsed = parseFindings(latestRows[0].findings);
      const sev = countSeverities(parsed);
      scanScore = Math.max(0, 100 - sev.critical * 25 - sev.high * 15 - sev.medium * 8 - sev.low * 3);
      scanInputs = [{ scan_id: String(latestRows[0].id), critical: sev.critical, high: sev.high, medium: sev.medium, low: sev.low, findings_count: parsed.length }];
    }
  }

  // ---- questionnaire component ----
  const answerRows = await sql`SELECT id, question_text, confidence_score FROM questionnaire_answers WHERE tenant_id = ${tenantId}`;
  const answers = answerRows.length;
  const questionnaireScore = Math.min(100, answers * 20);
  let questionnaireInputs: Array<{ answer_id: string; question_text: string; confidence_score: number }> = [];
  if (answerRows.length > 0) {
    questionnaireInputs = answerRows.map((r: Record<string, unknown>) => ({ answer_id: String(r.id), question_text: String(r.question_text || ""), confidence_score: Number(r.confidence_score || 0) }));
  }

  // ---- compliance component ----
  const taskRows = await sql`SELECT id, task_name, framework, status, evidence_url FROM compliance_tasks WHERE tenant_id = ${tenantId}`;
  const tasksTotal = taskRows.length;
  const tasksDone = taskRows.filter((t: Record<string, unknown>) => String(t.status || "") === "done").length;
  const complianceScore = tasksTotal > 0 ? Math.round((tasksDone / tasksTotal) * 100) : 0;
  let complianceInputs: Array<{ task_id: string; task_name: string; framework: string; status: string }> = [];
  if (tasksTotal > 0) {
    complianceInputs = taskRows.map((t: Record<string, unknown>) => ({ task_id: String(t.id), task_name: String(t.task_name || ""), framework: String(t.framework || ""), status: String(t.status || "") }));
  }

  // ---- remediation component ----
  let remediationsTotal = 0;
  let remediationsApplied = 0;
  let remediationsProposed = 0;
  let remRows: Record<string, unknown>[] = [];
  try {
    remRows = await sql`SELECT id, status, evidence_url FROM remediation_proposals WHERE tenant_id = ${tenantId}`;
    remediationsTotal = remRows.length;
    remediationsApplied = remRows.filter((r: Record<string, unknown>) => String(r.status || "") === "applied").length;
    remediationsProposed = remRows.filter((r: Record<string, unknown>) => String(r.status || "") === "proposed").length;
  } catch { /* table may not exist */ }
  const remediationScore = remediationsTotal > 0 ? Math.round((remediationsApplied / remediationsTotal) * 100) : 100;
  let remediationInputs: Array<{ remediation_id: string; status: string }> = [];
  if (remediationsTotal > 0) {
    remediationInputs = remRows.map((r: Record<string, unknown>) => ({ remediation_id: String(r.id), status: String(r.status || "") }));
  }

  // ---- buyer visibility component ----
  const days = 30;
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const viewRows = await sql`SELECT COUNT(*)::int AS count FROM trust_events WHERE tenant_id = ${tenantId} AND event_type = 'trust_center_viewed' AND created_at > ${cutoff}`;
  const buyerViews = Number(viewRows[0]?.count || 0);
  const buyerVisibilityScore = Math.min(100, Math.round(buyerViews / 10 * 20)); // 0-100 based on views: 0 views = 0, 5+ views = 80+, 20+ views = 100

  const findingsTotal = (await (async () => { const latestRows2 = await sql`SELECT findings FROM security_scans WHERE tenant_id = ${tenantId} ORDER BY created_at DESC LIMIT 1`; return latestRows2.length > 0 ? countSeverities(parseFindings(latestRows2[0].findings)) : { critical: 0, high: 0, medium: 0, low: 0 } })());

  const overall = scanCount > 0 || answers > 0 || tasksTotal > 0
    ? Math.round((scanScore + questionnaireScore + complianceScore + remediationScore + buyerVisibilityScore) / 5)
    : 0;

  return c.json({
    overall,
    breakdown: {
      scan: scanScore,
      questionnaire: questionnaireScore,
      compliance: complianceScore,
      remediation: remediationScore,
      buyer_visibility: buyerVisibilityScore,
    },
    evidence: {
      scans: scanCount,
      findings_total: findingsTotal.critical + findingsTotal.high + findingsTotal.medium + findingsTotal.low,
      findings_by_severity: findingsTotal,
      answers,
      tasks_done: tasksDone,
      tasks_total: tasksTotal,
      remediations_applied: remediationsApplied,
      remediations_proposed: remediationsProposed,
      buyer_views: buyerViews,
    },
    trace: [
      { component: "scan", score: scanScore, weight: 0.25, formula: "100 - critical*25 - high*15 - medium*8 - low*3", inputs: scanInputs.map((s: Record<string, unknown>) => ({ scan_id: s.scan_id, critical: s.critical, high: s.high, medium: s.medium, low: s.low, findings_count: s.findings_count })) },
      { component: "questionnaire", score: questionnaireScore, weight: 0.25, formula: "min(100, answers * 20)", inputs: questionnaireInputs.map((a: Record<string, unknown>) => ({ answer_id: a.answer_id, question_text: a.question_text, confidence_score: a.confidence_score })) },
      { component: "compliance", score: complianceScore, weight: 0.25, formula: "tasks_done / tasks_total * 100", inputs: complianceInputs.map((c: Record<string, unknown>) => ({ task_id: c.task_id, task_name: c.task_name, framework: c.framework, status: c.status })) },
      { component: "remediation", score: remediationScore, weight: 0.25, formula: "remediations_applied / remediations_total * 100", inputs: remediationInputs.map((r: Record<string, unknown>) => ({ remediation_id: r.remediation_id, status: r.status })) },
      { component: "buyer_visibility", score: buyerVisibilityScore, weight: 0.25, formula: "min(100, trust_center_views_last_30d / 10 * 20)", inputs: [{ buyer_views: buyerViews }] },
    ],
  });
};

router.post("/score", authMiddleware, requireScope("trust:read"), computeScoreHandler);
router.get("/score", authMiddleware, requireScope("trust:read"), computeScoreHandler);

// GET /api/trust/score/explain?component=scan
// Returns the inputs for one component, or all components if no param.
router.get("/score/explain", authMiddleware, requireScope("trust:read"), async (c) => {
  const tenantId = c.get("tenantId");
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);
  const component = c.req.query("component");

  // Re-run the score computation to gather inputs
  const scanCountRows = await sql`SELECT COUNT(*)::int AS count FROM security_scans WHERE tenant_id = ${tenantId}`;
  const scanCount = Number(scanCountRows[0]?.count || 0);
  const scanInputs: Array<{ scan_id: string; critical: number; high: number; medium: number; low: number; findings_count: number }> = [];
  let scanScore = 0;
  if (scanCount > 0) {
    const latestRows = await sql`SELECT id, findings FROM security_scans WHERE tenant_id = ${tenantId} ORDER BY created_at DESC LIMIT 1`;
    if (latestRows.length > 0) {
      const parsed = parseFindings(latestRows[0].findings);
      const sev = countSeverities(parsed);
      scanScore = Math.max(0, 100 - sev.critical * 25 - sev.high * 15 - sev.medium * 8 - sev.low * 3);
      scanInputs.push({ scan_id: String(latestRows[0].id), critical: sev.critical, high: sev.high, medium: sev.medium, low: sev.low, findings_count: parsed.length });
    }
  }

  const answerRows = await sql`SELECT id, question_text, confidence_score FROM questionnaire_answers WHERE tenant_id = ${tenantId}`;
  const questionnaireInputs = answerRows.map((r: Record<string, unknown>) => ({ answer_id: String(r.id), question_text: String(r.question_text || ""), confidence_score: Number(r.confidence_score || 0) }));
  const answers = answerRows.length;
  const questionnaireScore = Math.min(100, answers * 20);

  const taskRows = await sql`SELECT id, task_name, framework, status FROM compliance_tasks WHERE tenant_id = ${tenantId}`;
  const complianceInputs = taskRows.map((t: Record<string, unknown>) => ({ task_id: String(t.id), task_name: String(t.task_name || ""), framework: String(t.framework || ""), status: String(t.status || "") }));
  const tasksTotal = taskRows.length;
  const tasksDone = taskRows.filter((t: Record<string, unknown>) => String(t.status || "") === "done").length;
  const complianceScore = tasksTotal > 0 ? Math.round((tasksDone / tasksTotal) * 100) : 0;

  let remediationRows: Record<string, unknown>[] = [];
  try {
    remediationRows = await sql`SELECT id, status FROM remediation_proposals WHERE tenant_id = ${tenantId}`;
  } catch { /* table may not exist */ }
  const remediationInputs = remediationRows.map((r: Record<string, unknown>) => ({ remediation_id: String(r.id), status: String(r.status || "") }));
  const remediationsTotal = remediationRows.length;
  const remediationsApplied = remediationRows.filter((r: Record<string, unknown>) => String(r.status || "") === "applied").length;
  const remediationScore = remediationsTotal > 0 ? Math.round((remediationsApplied / remediationsTotal) * 100) : 100;

  const allComponents = [
    { component: "scan", score: scanScore, weight: 0.25, formula: "100 - critical*25 - high*15 - medium*8 - low*3", inputs: scanInputs },
    { component: "questionnaire", score: questionnaireScore, weight: 0.25, formula: "min(100, answers * 20)", inputs: questionnaireInputs },
    { component: "compliance", score: complianceScore, weight: 0.25, formula: "tasks_done / tasks_total * 100", inputs: complianceInputs },
    { component: "remediation", score: remediationScore, weight: 0.25, formula: "remediations_applied / remediations_total * 100", inputs: remediationInputs },
  ];

  if (component) {
    const found = allComponents.find((c) => c.component === component);
    if (!found) return c.json({ error: "Unknown component", code: 400 }, 400);
    return c.json(found);
  }
  return c.json(allComponents);
});

// GET /api/trust/events?limit=50
// Tenant-scoped recent trust events.

router.get("/events", authMiddleware, requireScope("trust:read"), async (c) => {
  const tenantId = c.get("tenantId");
  const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);

  const rawLimit = Number(c.req.query("limit") || 50);
  const limit = Number.isFinite(rawLimit) ? Math.min(50, Math.max(1, Math.trunc(rawLimit))) : 50;

  const rows = await sql`
    SELECT id, event_type, resource_id, metadata, created_at
    FROM trust_events
    WHERE tenant_id = ${tenantId}
    ORDER BY created_at DESC
    LIMIT ${limit}
  `;

  return c.json(rows);
});

// GET /api/trust/public/directory -> paginated list

export { router as scoreRouter };
