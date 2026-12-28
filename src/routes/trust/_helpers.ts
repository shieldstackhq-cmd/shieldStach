// Shared trust score helpers, types, and parsing utilities.
import type { NeonQueryFunction } from "@neondatabase/serverless";

export type Severity = "critical" | "high" | "medium" | "low";

export function parseFindings(raw: unknown): unknown[] {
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

export function countSeverities(findings: unknown[]): Record<Severity, number> {
  const typedFindings = findings as Record<string, unknown>[];
  const counts: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const f of typedFindings) {
    // Only count confirmed findings for Trust Score
    if (f?.confirmed === false) continue;
    const sev = String(f?.severity || "").toLowerCase() as Severity;
    if (sev in counts) counts[sev] += 1;
  }
  return counts;
}

// POST /api/trust/score v3 — returns explain trace with actual record IDs

export async function computeTrustScore(sql: NeonQueryFunction<false, false>, tenantId: string) {
  const scanCountRows = await sql`SELECT COUNT(*)::int AS count FROM security_scans WHERE tenant_id = ${tenantId}`;
  const scanCount = Number(scanCountRows[0]?.count || 0);
  let scanScore = 0;
  let latestFindings = { critical: 0, high: 0, medium: 0, low: 0 };

  if (scanCount > 0) {
    const latestRows = await sql`SELECT findings FROM security_scans WHERE tenant_id = ${tenantId} ORDER BY created_at DESC LIMIT 1`;
    const findings = latestRows.length > 0 ? parseFindings(latestRows[0].findings) : [];
    latestFindings = countSeverities(findings);
    const penalty = latestFindings.critical * 25 + latestFindings.high * 15 + latestFindings.medium * 8 + latestFindings.low * 3;
    scanScore = Math.max(0, 100 - penalty);
  }

  const answerRows = await sql`SELECT COUNT(*)::int AS count FROM questionnaire_answers WHERE tenant_id = ${tenantId}`;
  const answers = Number(answerRows[0]?.count || 0);
  const questionnaireScore = Math.min(100, answers * 20);

  const taskRows = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'done')::int AS done FROM compliance_tasks WHERE tenant_id = ${tenantId}`;
  const tasksTotal = Number(taskRows[0]?.total || 0);
  const tasksDone = Number(taskRows[0]?.done || 0);
  const complianceScore = tasksTotal > 0 ? Math.round((tasksDone / tasksTotal) * 100) : 0;

  let remediationsTotal = 0;
  let remediationsApplied = 0;
  let remediationsProposed = 0;
  try {
    const remRows = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'applied')::int AS applied, COUNT(*) FILTER (WHERE status = 'proposed')::int AS proposed FROM remediation_proposals WHERE tenant_id = ${tenantId}`;
    remediationsTotal = Number(remRows[0]?.total || 0);
    remediationsApplied = Number(remRows[0]?.applied || 0);
    remediationsProposed = Number(remRows[0]?.proposed || 0);
  } catch { /* table may not exist */ }
  const remediationScore = remediationsTotal > 0 ? Math.round((remediationsApplied / remediationsTotal) * 100) : 100;

  const overall = scanCount > 0 || answers > 0 || tasksTotal > 0
    ? Math.round((scanScore + questionnaireScore + complianceScore + remediationScore) / 4)
    : 0;

  return {
    overall,
    scanScore,
    questionnaireScore,
    complianceScore,
    remediationScore,
    latestFindings,
    answers,
    tasksTotal,
    remediationsTotal,
    remediationsApplied,
    remediationsProposed,
  };
}

// GET /api/trust/badge/:slug -> SVG
