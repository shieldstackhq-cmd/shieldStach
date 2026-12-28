// Pure finding diff helpers and scan_diffs persistence for post-scan verification.
import type { Finding } from "./scanner/owasp-map";

type SqlClient = (strings: TemplateStringsArray, ...values: any[]) => Promise<unknown[]>;

export type DiffFinding = Finding & {
  severity_changed?: boolean;
  previous_severity?: string;
};

export type FindingDiff = {
  new: Finding[];
  fixed: Finding[];
  still_open: DiffFinding[];
};

export type ScanDiffResult = {
  has_previous: boolean;
  prev_scan_id?: string;
  prev_scan_created_at?: unknown;
  new_count: number;
  fixed_count: number;
  still_open_count: number;
  alert_findings: Finding[];
};

function findingKey(f: Finding): string {
  return `${String(f?.owasp_category || "")}::${String(f?.endpoint || "")}`;
}

export function parseFindings(value: unknown): Finding[] {
  if (Array.isArray(value)) return value as Finding[];
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? (parsed as Finding[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function diffFindings(prev: Finding[], current: Finding[]): FindingDiff {
  const prevMap = new Map<string, Finding>();
  for (const f of prev || []) {
    const k = findingKey(f);
    if (!prevMap.has(k)) prevMap.set(k, f);
  }
  const currentMap = new Map<string, Finding>();
  for (const f of current || []) {
    const k = findingKey(f);
    if (!currentMap.has(k)) currentMap.set(k, f);
  }

  const added: Finding[] = [];
  const stillOpen: DiffFinding[] = [];
  const fixed: Finding[] = [];

  for (const f of current || []) {
    const old = prevMap.get(findingKey(f));
    if (!old) {
      added.push({ ...f });
      continue;
    }
    if (old.severity !== f.severity) {
      stillOpen.push({
        ...f,
        severity_changed: true,
        previous_severity: old.severity,
      });
    } else {
      stillOpen.push({ ...f });
    }
  }

  for (const f of prev || []) {
    if (!currentMap.has(findingKey(f))) {
      fixed.push({ ...f });
    }
  }

  return { new: added, fixed, still_open: stillOpen };
}

function summary(f: Finding) {
  return {
    owasp_category: f.owasp_category,
    endpoint: f.endpoint,
    severity: f.severity,
  };
}

export async function recordScanDiff(
  sql: SqlClient,
  tenantId: string,
  targetUrl: string,
  scanId: string,
  currentFindings: Finding[]
): Promise<ScanDiffResult> {
  const prevRows = (await sql`
    SELECT id, findings, created_at
    FROM security_scans
    WHERE tenant_id = ${tenantId} AND target_url = ${targetUrl} AND id != ${scanId}
    ORDER BY created_at DESC
    LIMIT 1
  `) as Array<{ id: string; findings: unknown; created_at?: unknown }>;

  const prev = prevRows?.[0];
  if (!prev) {
    return {
      has_previous: false,
      new_count: 0,
      fixed_count: 0,
      still_open_count: 0,
      alert_findings: currentFindings,
    };
  }

  const diff = diffFindings(parseFindings(prev.findings), currentFindings);
  const diffJson = {
    new: diff.new.map(summary),
    fixed: diff.fixed.map(summary),
    still_open_count: diff.still_open.length,
  };

  await sql`
    INSERT INTO scan_diffs
      (tenant_id, scan_id, prev_scan_id, new_findings, fixed_findings, still_open_findings, diff_json)
    VALUES
      (${tenantId}, ${scanId}, ${String(prev.id)}, ${diff.new.length}, ${diff.fixed.length}, ${diff.still_open.length}, ${JSON.stringify(diffJson)})
  `;

  return {
    has_previous: true,
    prev_scan_id: String(prev.id),
    prev_scan_created_at: prev.created_at,
    new_count: diff.new.length,
    fixed_count: diff.fixed.length,
    still_open_count: diff.still_open.length,
    alert_findings: diff.new,
  };
}
