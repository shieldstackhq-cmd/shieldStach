import { neon } from "@neondatabase/serverless";

// Ensure v3 tables/columns exist (auto-create if migrations are manual)
export async function ensureV3Tables(sql: any) {
  try {
    await sql`ALTER TABLE vendors ADD COLUMN IF NOT EXISTS last_auto_update timestamptz`;
    await sql`ALTER TABLE ai_systems ADD COLUMN IF NOT EXISTS last_auto_update timestamptz`;
    await sql`ALTER TABLE ai_systems ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb`;
    await sql`
      CREATE TABLE IF NOT EXISTS vendor_risk_events (
        id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
        tenant_id uuid NOT NULL,
        vendor_id uuid NOT NULL,
        finding_id text NOT NULL,
        event_type text NOT NULL,
        previous_risk_level text NOT NULL,
        new_risk_level text NOT NULL,
        metadata jsonb DEFAULT '{}'::jsonb,
        created_at timestamptz DEFAULT now()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS ai_system_risk_events (
        id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
        tenant_id uuid NOT NULL,
        ai_system_id uuid NOT NULL,
        finding_id text NOT NULL,
        event_type text NOT NULL,
        previous_risk text NOT NULL,
        new_risk text NOT NULL,
        metadata jsonb DEFAULT '{}'::jsonb,
        created_at timestamptz DEFAULT now()
      )
    `;
  } catch (e) {
    console.error("ensureV3Tables error:", e);
  }
}

type Severity = "critical" | "high" | "medium" | "low";

function extractHostname(endpoint: string): string {
  try {
    const u = new URL(endpoint);
    return u.hostname.toLowerCase();
  } catch { // fail-open: ignore non-critical failure
    // maybe it's just a hostname
    return String(endpoint || "").toLowerCase().split("/")[0].split(":")[0];
  }
}

function domainMatches(hostname: string, domain: string): boolean {
  const d = String(domain || "").toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").split(":")[0];
  if (!d) return false;
  if (hostname === d) return true;
  // subdomain match: hostname ends with .domain
  if (hostname.endsWith("." + d)) return true;
  return false;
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

function countSeverities(findings: any[]): Record<Severity, number> {
  const counts: Record<Severity, number> = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const f of findings) {
    if (f?.confirmed === false) continue;
    const sev = String(f?.severity || "").toLowerCase() as Severity;
    if (sev in counts) counts[sev] += 1;
  }
  return counts;
}

function computeVendorRiskFromCounts(counts: Record<Severity, number>): string {
  if (counts.critical > 0) return "high";
  if (counts.high > 0) return "high";
  if (counts.medium > 0) return "medium";
  return "low";
}

function computeAIRisk(finding: any): string {
  const sev = String(finding?.severity || "").toLowerCase();
  if (sev === "critical" || sev === "high") return "high";
  if (sev === "medium") return "medium";
  return "low";
}

// POST helpers exported

export async function propagateFindingToVendors(
  sql: any,
  tenantId: string,
  finding: any,
  scanId: string,
  findingId?: string
): Promise<{ vendor_id: string; previous: string; new: string } | null> {
  try {
    const hostname = extractHostname(finding.endpoint || "");
    if (!hostname) return null;

    // find vendors matching hostname
    const vendors = await sql`SELECT id, name, domain, risk_level FROM vendors WHERE tenant_id = ${tenantId}`;
    const matching = vendors.filter((v: any) => domainMatches(hostname, v.domain));

    let result: { vendor_id: string; previous: string; new: string } | null = null;

    for (const v of matching) {
      const previous = String(v.risk_level || "unknown");

      // compute new risk from all findings on that vendor's domain across scans
      const scans = await sql`SELECT findings FROM security_scans WHERE tenant_id = ${tenantId}`;
      const domainFindings: any[] = [];
      for (const s of scans) {
        const parsed = parseFindings(s.findings);
        for (const f of parsed) {
          const fh = extractHostname(f.endpoint || "");
          if (domainMatches(fh, v.domain)) {
            domainFindings.push(f);
          }
        }
      }
      const counts = countSeverities(domainFindings);
      const newRisk = computeVendorRiskFromCounts(counts);

      if (newRisk !== previous && previous !== "unknown") {
        // only update if changed and previous known? Spec says if risk_level changed
      }
      // Spec: if risk_level changed, update
      if (newRisk !== previous) {
        await sql`UPDATE vendors SET risk_level = ${newRisk}, last_checked_at = now(), last_auto_update = now() WHERE id = ${v.id} AND tenant_id = ${tenantId}`;
        await sql`INSERT INTO vendor_risk_events (tenant_id, vendor_id, finding_id, event_type, previous_risk_level, new_risk_level, metadata)
          VALUES (${tenantId}, ${v.id}, ${String(findingId || finding.owasp_category || finding.endpoint || "")}, ${"finding_detected"}, ${previous}, ${newRisk}, ${JSON.stringify({ scan_id: scanId, severity: finding.severity, owasp_category: finding.owasp_category, endpoint: finding.endpoint })}::jsonb)`;
        result = { vendor_id: String(v.id), previous, new: newRisk };
      }
    }

    return result;
  } catch (e) {
    console.error("propagateFindingToVendors error:", e);
    return null;
  }
}

export async function propagateFindingToAISystems(
  sql: any,
  tenantId: string,
  finding: any,
  scanId: string,
  findingId?: string
): Promise<{ ai_system_id: string; previous: string; new: string } | null> {
  try {
    const hostname = extractHostname(finding.endpoint || "");
    const providerHint = String(finding.owasp_category || "").toLowerCase();

    const aiSystems = await sql`SELECT id, name, provider, risk_level, metadata FROM ai_systems WHERE tenant_id = ${tenantId}`;
    const matching = aiSystems.filter((ai: any) => {
      const provDomain = extractHostname(ai.provider || "");
      if (hostname && provDomain && domainMatches(hostname, provDomain)) return true;
      // name matches provider
      const nameLower = String(ai.name || "").toLowerCase();
      if (hostname && nameLower.includes(hostname)) return true;
      if (ai.provider && String(ai.provider).toLowerCase().includes(hostname)) return true;
      // provider domain match via name
      if (ai.provider && String(ai.provider).toLowerCase() === hostname) return true;
      return false;
    });

    let result: { ai_system_id: string; previous: string; new: string } | null = null;

    const newRisk = computeAIRisk(finding);
    const isA03Injection = String(finding.owasp_category || "").toUpperCase() === "A03";

    for (const ai of matching) {
      const previous = String(ai.risk_level || "low");

      // build metadata update for permissions_warning
      let metadata = ai.metadata || {};
      if (typeof metadata === "string") {
        try { metadata = JSON.parse(metadata); } catch { metadata = {}; }
      }
      if (isA03Injection) {
        metadata = { ...metadata, permissions_warning: true };
      }

      if (newRisk !== previous || isA03Injection) {
        await sql`UPDATE ai_systems SET last_seen_at = now(), risk_level = ${newRisk}, metadata = ${JSON.stringify(metadata)}::jsonb WHERE id = ${ai.id} AND tenant_id = ${tenantId}`;
        await sql`INSERT INTO ai_system_risk_events (tenant_id, ai_system_id, finding_id, event_type, previous_risk, new_risk, metadata)
          VALUES (${tenantId}, ${ai.id}, ${String(findingId || finding.owasp_category || finding.endpoint || "")}, ${"finding_detected"}, ${previous}, ${newRisk}, ${JSON.stringify({ scan_id: scanId, severity: finding.severity, owasp_category: finding.owasp_category, endpoint: finding.endpoint, permissions_warning: isA03Injection })}::jsonb)`;
        result = { ai_system_id: String(ai.id), previous, new: newRisk };
      }
    }

    return result;
  } catch (e) {
    console.error("propagateFindingToAISystems error:", e);
    return null;
  }
}

// Reuse trust score formula from src/routes/trust.ts (computeTrustScore helper)
async function computeTrustScoreOverall(sql: any, tenantId: string): Promise<number> {
  const scanCountRows = await sql`SELECT COUNT(*)::int AS count FROM security_scans WHERE tenant_id = ${tenantId}`;
  const scanCount = Number(scanCountRows[0]?.count || 0);
  let scanScore = 0;
  if (scanCount > 0) {
    const latestRows = await sql`SELECT findings FROM security_scans WHERE tenant_id = ${tenantId} ORDER BY created_at DESC LIMIT 1`;
    if (latestRows.length > 0) {
      const findings = parseFindings(latestRows[0].findings);
      const sev = countSeverities(findings);
      scanScore = Math.max(0, 100 - sev.critical * 25 - sev.high * 15 - sev.medium * 8 - sev.low * 3);
    }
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
  try {
    const remRows = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'applied')::int AS applied FROM remediation_proposals WHERE tenant_id = ${tenantId}`;
    remediationsTotal = Number(remRows[0]?.total || 0);
    remediationsApplied = Number(remRows[0]?.applied || 0);
  } catch { /* table may not exist */ }
  const remediationScore = remediationsTotal > 0 ? Math.round((remediationsApplied / remediationsTotal) * 100) : 100;

  const overall = scanCount > 0 || answers > 0 || tasksTotal > 0
    ? Math.round((scanScore + questionnaireScore + complianceScore + remediationScore) / 4)
    : 0;

  return overall;
}

export async function computeTrustDelta(
  sql: any,
  tenantId: string,
  finding: any
): Promise<{ current_overall: number; projected_overall: number; delta: number }> {
  try {
    const current = await computeTrustScoreOverall(sql, tenantId);

    // projected: if this finding were resolved, remove its penalty
    // We compute by recomputing scan score excluding this finding
    const scanCountRows = await sql`SELECT COUNT(*)::int AS count FROM security_scans WHERE tenant_id = ${tenantId}`;
    const scanCount = Number(scanCountRows[0]?.count || 0);

    let projectedScanScore = 0;
    if (scanCount > 0) {
      const latestRows = await sql`SELECT findings FROM security_scans WHERE tenant_id = ${tenantId} ORDER BY created_at DESC LIMIT 1`;
      if (latestRows.length > 0) {
        const findings = parseFindings(latestRows[0].findings);
        // remove the matching finding
        const remaining = findings.filter((f: any) => {
          return !(f.severity === finding.severity && f.owasp_category === finding.owasp_category && f.endpoint === finding.endpoint);
        });
        const sev = countSeverities(remaining);
        projectedScanScore = Math.max(0, 100 - sev.critical * 25 - sev.high * 15 - sev.medium * 8 - sev.low * 3);
      }
    }

    // other components unchanged
    const answerRows = await sql`SELECT COUNT(*)::int AS count FROM questionnaire_answers WHERE tenant_id = ${tenantId}`;
    const answers = Number(answerRows[0]?.count || 0);
    const questionnaireScore = Math.min(100, answers * 20);

    const taskRows = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'done')::int AS done FROM compliance_tasks WHERE tenant_id = ${tenantId}`;
    const tasksTotal = Number(taskRows[0]?.total || 0);
    const tasksDone = Number(taskRows[0]?.done || 0);
    const complianceScore = tasksTotal > 0 ? Math.round((tasksDone / tasksTotal) * 100) : 0;

    let remediationsTotal = 0;
    let remediationsApplied = 0;
    try {
      const remRows = await sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status = 'applied')::int AS applied FROM remediation_proposals WHERE tenant_id = ${tenantId}`;
      remediationsTotal = Number(remRows[0]?.total || 0);
      remediationsApplied = Number(remRows[0]?.applied || 0);
    } catch { /* table may not exist */ }
    const remediationScore = remediationsTotal > 0 ? Math.round((remediationsApplied / remediationsTotal) * 100) : 100;

    const projected = scanCount > 0 || answers > 0 || tasksTotal > 0
      ? Math.round((projectedScanScore + questionnaireScore + complianceScore + remediationScore) / 4)
      : 0;

    return { current_overall: current, projected_overall: projected, delta: projected - current };
  } catch (e) {
    console.error("computeTrustDelta error:", e);
    return { current_overall: 0, projected_overall: 0, delta: 0 };
  }
}

export async function propagateScanFindings(
  sql: any,
  tenantId: string,
  scanId: string
): Promise<{ vendors_updated: number; ai_systems_updated: number; deltas: any[] }> {
  let vendorsUpdated = 0;
  let aiSystemsUpdated = 0;
  const deltas: any[] = [];

  try {
    const [scan] = await sql`SELECT findings FROM security_scans WHERE id = ${scanId} AND tenant_id = ${tenantId} LIMIT 1`;
    if (!scan) return { vendors_updated: 0, ai_systems_updated: 0, deltas: [] };

    const findings = parseFindings(scan.findings);
    for (let i = 0; i < findings.length; i++) {
      const f = findings[i];
      if (f?.confirmed === false) continue;
      const fid = `finding:${scanId}:${i}`;
      try {
        const vChange = await propagateFindingToVendors(sql, tenantId, f, scanId, fid);
        if (vChange) {
          vendorsUpdated += 1;
          const delta = await computeTrustDelta(sql, tenantId, f);
          deltas.push({ type: "vendor", ...vChange, trust_delta: delta, finding_id: fid });
        }
      } catch (e) {
        console.error("vendor propagation failed:", e);
      }
      try {
        const aiChange = await propagateFindingToAISystems(sql, tenantId, f, scanId, fid);
        if (aiChange) {
          aiSystemsUpdated += 1;
          const delta = await computeTrustDelta(sql, tenantId, f);
          deltas.push({ type: "ai_system", ...aiChange, trust_delta: delta, finding_id: fid });
        }
      } catch (e) {
        console.error("ai system propagation failed:", e);
      }
    }
  } catch (e) {
    console.error("propagateScanFindings error:", e);
  }

  return { vendors_updated: vendorsUpdated, ai_systems_updated: aiSystemsUpdated, deltas };
}
