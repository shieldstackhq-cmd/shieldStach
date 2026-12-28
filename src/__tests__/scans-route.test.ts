import { describe, it, expect, beforeEach, vi } from "vitest";

const state = vi.hoisted(() => ({
  safe: true,
  scanResult: {
    findings: [{ owasp_category: "A05", severity: "medium" }],
    status: "complete",
  },
  scanRow: null as Record<string, unknown> | null,
  getScanRows: [] as Record<string, unknown>[],
}));

vi.mock("../lib/scanner", () => ({
  runScanner: vi.fn(async () => state.scanResult),
}));

vi.mock("../lib/scanner/ssrf-guard", () => ({
  isSafeTargetAsync: vi.fn(async () => state.safe),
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
      mockSql((q) => {
        if (q.includes("SELECT paused_until FROM tenants")) return [{ paused_until: null }];
        if (q.includes("SELECT plan FROM tenants")) return [{ plan: "growth" }];
        if (q.includes("COUNT(*)::int AS c FROM security_scans")) return [{ c: 0 }];
        if (q.includes("count(*) AS c FROM security_scans")) return [{ c: 0 }];
        if (q.includes("INSERT INTO security_scans")) return state.scanRow ? [state.scanRow] : [];
        if (q.includes("SELECT * FROM security_scans WHERE id =")) return state.getScanRows;
        return [];
      }),
  };
});

import { makeApp, mockJwt } from "./_helpers";
import { scansRouter } from "../routes/scans";

const ENV = { DATABASE_URL: "postgres://mock" };

async function app() {
  return makeApp("/api/scans", scansRouter);
}

async function ownerToken() {
  return mockJwt({ userId: "user-1", tenantId: "tenant-1", role: "owner" });
}

describe("scans routes", () => {
  beforeEach(() => {
    state.safe = true;
    state.scanResult = {
      findings: [{ owasp_category: "A05", severity: "medium" }],
      status: "complete",
    };
    state.scanRow = null;
    state.getScanRows = [];
  });

  it("POST /api/scans returns 400 unsafe_target for an unsafe target", async () => {
    state.safe = false;
    const res = await (await app()).request(
      "/api/scans",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await ownerToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ target_url: "http://localhost:3000" }),
      },
      ENV
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string; code: number };
    expect(body.error).toBe("unsafe_target");
    expect(body.code).toBe(400);
  });

  it("POST /api/scans returns 200 for a safe target with a findings array", async () => {
    state.scanRow = {
      id: "scan-1",
      tenant_id: "tenant-1",
      target_url: "https://example.com",
      status: "complete",
      findings: state.scanResult.findings,
    };
    const res = await (await app()).request(
      "/api/scans",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await ownerToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ target_url: "https://example.com" }),
      },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { id: string; findings: unknown[] };
    expect(body.id).toBe("scan-1");
    expect(Array.isArray(body.findings)).toBe(true);
    expect(body.findings).toHaveLength(1);
  });

  it("GET /api/scans/:id returns 404 for another tenant's scan", async () => {
    state.getScanRows = [
      { id: "scan-other", tenant_id: "tenant-other", status: "complete", findings: [] },
    ];
    const res = await (await app()).request(
      "/api/scans/scan-other",
      { headers: { Authorization: `Bearer ${await ownerToken()}` } },
      ENV
    );
    expect(res.status).toBe(404);
    const body = (await res.json()) as { error: string; code: number };
    expect(body.error).toBe("Not found");
    expect(body.code).toBe(404);
  });

  it("GET /api/scans/:id returns 200 for the caller's scan", async () => {
    state.getScanRows = [
      { id: "scan-own", tenant_id: "tenant-1", status: "complete", findings: [] },
    ];
    const res = await (await app()).request(
      "/api/scans/scan-own",
      { headers: { Authorization: `Bearer ${await ownerToken()}` } },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { id: string };
    expect(body.id).toBe("scan-own");
  });
});
