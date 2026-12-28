import { describe, it, expect, beforeEach, vi } from "vitest";

const state = vi.hoisted(() => ({
  scanResult: {
    findings: [] as Array<Record<string, unknown>>,
    status: "complete" as "complete" | "partial",
  },
  scanInsert: null as Record<string, unknown> | null,
  prevScan: null as Record<string, unknown> | null,
  scanRow: null as Record<string, unknown> | null,
  prevDetailScan: null as Record<string, unknown> | null,
  diffRow: null as Record<string, unknown> | null,
  diffInserts: [] as unknown[][],
}));

vi.mock("../lib/scanner", () => ({
  runScanner: vi.fn(async () => state.scanResult),
}));

vi.mock("../lib/scanner/ssrf-guard", () => ({
  isSafeTargetAsync: vi.fn(async () => true),
}));

vi.mock("../lib/trust", () => ({
  emitTrustEvent: vi.fn(async () => {}),
}));

vi.mock("../lib/trust-graph-v3", () => ({
  ensureV3Tables: vi.fn(async () => {}),
  propagateScanFindings: vi.fn(async () => ({})),
}));

vi.mock("../routes/webhooks", () => ({
  deliverWebhooks: vi.fn(async () => {}),
}));

vi.mock("../lib/alerts", () => ({
  deliverAlert: vi.fn(async () => {}),
}));

vi.mock("@neondatabase/serverless", async () => {
  const { mockSql } = await import("./_helpers");
  return {
    neon: () =>
      mockSql((q, values) => {
        if (q.includes("SELECT paused_until FROM tenants")) return [{ paused_until: null }];
        if (q.includes("SELECT plan FROM tenants")) return [{ plan: "growth" }];
        if (q.includes("COUNT(*)::int AS c FROM security_scans")) return [{ c: 0 }];
        if (q.includes("count(*) AS c FROM security_scans")) return [{ c: 0 }];
        if (q.includes("INSERT INTO security_scans")) return state.scanInsert ? [state.scanInsert] : [];
        if (q.includes("SELECT id, findings, created_at") && q.includes("WHERE tenant_id")) {
          return state.prevScan ? [state.prevScan] : [];
        }
        if (q.includes("SELECT id, findings, created_at") && q.includes("WHERE id =")) {
          return state.prevDetailScan ? [state.prevDetailScan] : [];
        }
        if (q.includes("SELECT * FROM security_scans WHERE id =")) {
          return state.scanRow ? [state.scanRow] : [];
        }
        if (q.includes("SELECT * FROM scan_diffs")) {
          return state.diffRow ? [state.diffRow] : [];
        }
        if (q.includes("INSERT INTO scan_diffs")) {
          state.diffInserts.push(values);
          return [];
        }
        return [];
      }),
  };
});

import { makeApp, mockJwt } from "./_helpers";
import { scansRouter } from "../routes/scans";

const ENV = { DATABASE_URL: "postgres://mock" };

function finding(overrides: Record<string, unknown> = {}) {
  return {
    severity: "high",
    owasp_category: "A05",
    endpoint: "https://example.com/a",
    evidence: "missing header",
    fix_suggestion: "Add header",
    confirmed: true,
    ...overrides,
  };
}

async function token() {
  return mockJwt({ userId: "user-1", tenantId: "tenant-1", role: "owner" });
}

describe("scan diff routes", () => {
  beforeEach(() => {
    state.scanResult = { findings: [], status: "complete" };
    state.scanInsert = null;
    state.prevScan = null;
    state.scanRow = null;
    state.prevDetailScan = null;
    state.diffRow = null;
    state.diffInserts = [];
  });

  it("POST /api/scans inserts a scan_diffs row when a previous scan exists", async () => {
    const prevFindings = [
      finding({ severity: "low", endpoint: "https://example.com/a" }),
      finding({ severity: "medium", endpoint: "https://example.com/b" }),
      finding({ severity: "high", endpoint: "https://example.com/fixed" }),
    ];
    const currentFindings = [
      finding({ severity: "high", endpoint: "https://example.com/a" }),
      finding({ severity: "medium", endpoint: "https://example.com/b" }),
      finding({ severity: "high", owasp_category: "A07", endpoint: "https://example.com/new" }),
    ];
    state.scanResult = { findings: currentFindings, status: "complete" };
    state.scanInsert = {
      id: "scan-2",
      tenant_id: "tenant-1",
      target_url: "https://example.com",
      status: "complete",
      findings: currentFindings,
      created_at: "2026-12-28T00:00:00.000Z",
    };
    state.prevScan = {
      id: "scan-1",
      findings: JSON.stringify(prevFindings),
      created_at: "2026-12-27T00:00:00.000Z",
    };

    const res = await (await makeApp("/api/scans", scansRouter)).request(
      "/api/scans",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await token()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ target_url: "https://example.com" }),
      },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      id: string;
      diff: { new_count: number; fixed_count: number; still_open_count: number };
    };
    expect(body.id).toBe("scan-2");
    expect(body.diff).toMatchObject({ new_count: 1, fixed_count: 1, still_open_count: 2 });

    expect(state.diffInserts).toHaveLength(1);
    const values = state.diffInserts[0];
    expect(values[0]).toBe("tenant-1");
    expect(values[1]).toBe("scan-2");
    expect(values[2]).toBe("scan-1");
    expect(values[3]).toBe(1);
    expect(values[4]).toBe(1);
    expect(values[5]).toBe(2);
    const diffJson = JSON.parse(String(values[6]));
    expect(diffJson.new).toEqual([
      { owasp_category: "A07", endpoint: "https://example.com/new", severity: "high" },
    ]);
    expect(diffJson.fixed).toEqual([
      { owasp_category: "A05", endpoint: "https://example.com/fixed", severity: "high" },
    ]);
    expect(diffJson.still_open_count).toBe(2);
  });

  it("GET /api/scans/:id/diff returns stored counts without details", async () => {
    state.scanRow = {
      id: "scan-2",
      tenant_id: "tenant-1",
      target_url: "https://example.com",
      findings: [],
    };
    state.diffRow = {
      scan_id: "scan-2",
      prev_scan_id: "scan-1",
      new_findings: 1,
      fixed_findings: 1,
      still_open_findings: 2,
      created_at: "2026-12-28T00:00:00.000Z",
    };

    const res = await (await makeApp("/api/scans", scansRouter)).request(
      "/api/scans/scan-2/diff",
      { headers: { Authorization: `Bearer ${await token()}` } },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).toMatchObject({
      has_previous: true,
      prev_scan_id: "scan-1",
      new_count: 1,
      fixed_count: 1,
      still_open_count: 2,
    });
    expect(body.new).toBeUndefined();
  });

  it("GET /api/scans/:id/diff returns first-scan shape when no previous scan exists", async () => {
    state.scanRow = {
      id: "scan-first",
      tenant_id: "tenant-1",
      target_url: "https://example.com",
      findings: [finding()],
    };
    state.diffRow = null;

    const res = await (await makeApp("/api/scans", scansRouter)).request(
      "/api/scans/scan-first/diff",
      { headers: { Authorization: `Bearer ${await token()}` } },
      ENV
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      has_previous: false,
      new_count: 0,
      fixed_count: 0,
      still_open_count: 0,
    });
  });

  it("GET /api/scans/:id/diff?details=true returns full new, fixed, and still-open findings", async () => {
    const prevFindings = [
      finding({ severity: "low", endpoint: "https://example.com/a" }),
      finding({ severity: "high", endpoint: "https://example.com/fixed", evidence: "old evidence" }),
    ];
    const currentFindings = [
      finding({ severity: "high", endpoint: "https://example.com/a" }),
      finding({ severity: "high", owasp_category: "A07", endpoint: "https://example.com/new", evidence: "new evidence" }),
    ];
    state.scanRow = {
      id: "scan-2",
      tenant_id: "tenant-1",
      target_url: "https://example.com",
      findings: currentFindings,
    };
    state.prevDetailScan = {
      id: "scan-1",
      findings: prevFindings,
      created_at: "2026-12-27T00:00:00.000Z",
    };
    state.diffRow = {
      scan_id: "scan-2",
      prev_scan_id: "scan-1",
      new_findings: 1,
      fixed_findings: 1,
      still_open_findings: 1,
      created_at: "2026-12-28T00:00:00.000Z",
    };

    const res = await (await makeApp("/api/scans", scansRouter)).request(
      "/api/scans/scan-2/diff?details=true",
      { headers: { Authorization: `Bearer ${await token()}` } },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      new: Array<Record<string, unknown>>;
      fixed: Array<Record<string, unknown>>;
      still_open: Array<Record<string, unknown>>;
    };
    expect(body.new).toHaveLength(1);
    expect(body.new[0].endpoint).toBe("https://example.com/new");
    expect(body.new[0].evidence).toBe("new evidence");
    expect(body.new[0].fix_suggestion).toBe("Add header");
    expect(body.fixed).toHaveLength(1);
    expect(body.fixed[0].evidence).toBe("old evidence");
    expect(body.still_open).toHaveLength(1);
    expect(body.still_open[0].severity_changed).toBe(true);
    expect(body.still_open[0].previous_severity).toBe("low");
  });

  it("GET /api/scans/:id/diff returns 404 for another tenant's scan", async () => {
    state.scanRow = {
      id: "scan-other",
      tenant_id: "tenant-other",
      target_url: "https://example.com",
      findings: [],
    };
    const res = await (await makeApp("/api/scans", scansRouter)).request(
      "/api/scans/scan-other/diff",
      { headers: { Authorization: `Bearer ${await token()}` } },
      ENV
    );
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Not found", code: 404 });
  });
});
