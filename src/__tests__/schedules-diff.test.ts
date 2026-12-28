import { describe, it, expect, beforeEach, vi } from "vitest";

const state = vi.hoisted(() => ({
  scanResult: {
    findings: [] as Array<Record<string, unknown>>,
    status: "complete" as "complete" | "partial",
  },
  prevScan: null as Record<string, unknown> | null,
  alertFindings: [] as Array<Record<string, unknown>>,
  diffInserts: [] as unknown[][],
}));

vi.mock("../lib/scanner", () => ({
  runScanner: vi.fn(async () => state.scanResult),
}));

vi.mock("../lib/trust", () => ({
  emitTrustEvent: vi.fn(async () => {}),
}));

vi.mock("../lib/alerts", () => ({
  deliverAlert: vi.fn(async (_env: unknown, _tenantId: string, finding: Record<string, unknown>) => {
    state.alertFindings.push(finding);
  }),
}));

vi.mock("@neondatabase/serverless", async () => {
  const { mockSql } = await import("./_helpers");
  return {
    neon: () =>
      mockSql((q, values) => {
        if (q.includes("SELECT * FROM schedules WHERE id =")) {
          return [{ id: "sched-1", tenant_id: "tenant-1", target_url: "https://example.com", next_run_at: "2026-12-28T01:00:00.000Z" }];
        }
        if (q.includes("INSERT INTO security_scans")) {
          return [{
            id: "scan-sched-2",
            tenant_id: "tenant-1",
            target_url: "https://example.com",
            status: state.scanResult.status,
            findings: state.scanResult.findings,
          }];
        }
        if (q.includes("SELECT id, findings, created_at") && q.includes("WHERE tenant_id")) {
          return state.prevScan ? [state.prevScan] : [];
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
import { schedulesRouter } from "../routes/schedules";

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

describe("scheduled scan diff alerting", () => {
  beforeEach(() => {
    state.scanResult = { findings: [], status: "complete" };
    state.prevScan = null;
    state.alertFindings = [];
    state.diffInserts = [];
  });

  it("scheduled run alerts only on new findings when a previous scan exists", async () => {
    state.prevScan = {
      id: "scan-sched-1",
      findings: [finding({ owasp_category: "A05", endpoint: "https://example.com/a" })],
      created_at: "2026-12-27T00:00:00.000Z",
    };
    const newFinding = finding({
      owasp_category: "A07",
      endpoint: "https://example.com/new",
    });
    state.scanResult = {
      findings: [
        finding({ owasp_category: "A05", endpoint: "https://example.com/a" }),
        newFinding,
      ],
      status: "complete",
    };

    const res = await (await makeApp("/api/schedules", schedulesRouter)).request(
      "/api/schedules/sched-1/run",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${await token()}` },
      },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { diff: { new_count: number; still_open_count: number } };
    expect(body.diff).toMatchObject({ new_count: 1, fixed_count: 0, still_open_count: 1 });
    expect(state.diffInserts).toHaveLength(1);
    expect(state.alertFindings).toHaveLength(1);
    expect(state.alertFindings[0].endpoint).toBe("https://example.com/new");
  });

  it("scheduled run fires no alert when the diff has zero new findings", async () => {
    state.prevScan = {
      id: "scan-sched-1",
      findings: [finding({ owasp_category: "A05", endpoint: "https://example.com/a" })],
      created_at: "2026-12-27T00:00:00.000Z",
    };
    state.scanResult = {
      findings: [finding({ owasp_category: "A05", endpoint: "https://example.com/a" })],
      status: "complete",
    };

    const res = await (await makeApp("/api/schedules", schedulesRouter)).request(
      "/api/schedules/sched-1/run",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${await token()}` },
      },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { diff: { new_count: number; still_open_count: number } };
    expect(body.diff).toMatchObject({ new_count: 0, fixed_count: 0, still_open_count: 1 });
    expect(state.diffInserts).toHaveLength(1);
    expect(state.alertFindings).toHaveLength(0);
  });
});
