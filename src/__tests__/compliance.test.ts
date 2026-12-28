import { describe, it, expect, beforeEach, vi } from "vitest";

const state = vi.hoisted(() => ({
  tasks: [] as { id: string; framework: string; task_name: string; status: string }[],
  totalControls: 4,
  withEvidence: 2,
  queries: [] as string[],
}));

vi.mock("@neondatabase/serverless", async () => {
  const { mockSql } = await import("./_helpers");
  return {
    neon: () =>
      mockSql(() => []),
  };
});

vi.mock("../lib/db", async () => {
  const { mockSql } = await import("./_helpers");
  return {
    sql: mockSql((q) => {
      state.queries.push(q);
      if (q.includes("SELECT id, framework, task_name, status, evidence_url, updated_at FROM compliance_tasks")) {
        return state.tasks;
      }
      if (q.includes("FROM control_finding_map")) return [{ c: state.totalControls }];
      if (q.includes("FROM compliance_tasks") && q.includes("evidence_id IS NOT NULL")) {
        return [{ c: state.withEvidence }];
      }
      return [];
    }),
    query: async () => [],
  };
});

import { makeApp, mockJwt } from "./_helpers";
import { complianceRouter } from "../routes/compliance";

const ENV = { DATABASE_URL: "postgres://mock" };

async function app() {
  return makeApp("/api/compliance", complianceRouter);
}

async function ownerToken() {
  return mockJwt({ userId: "user-1", tenantId: "tenant-1", role: "owner" });
}

describe("compliance routes", () => {
  beforeEach(() => {
    state.tasks = [];
    state.totalControls = 4;
    state.withEvidence = 2;
    state.queries = [];
  });

  it("GET /api/compliance/tasks?framework=soc2 returns 200", async () => {
    state.tasks = [{ id: "task-1", framework: "soc2", task_name: "Access review", status: "done" }];
    const res = await (await app()).request(
      "/api/compliance/tasks?framework=soc2",
      { headers: { Authorization: `Bearer ${await ownerToken()}` } },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { id: string; framework: string }[];
    expect(Array.isArray(body)).toBe(true);
    expect(body).toHaveLength(1);
    expect(body[0].framework).toBe("soc2");
    expect(state.queries.some((q) => q.includes("framework ="))).toBe(true);
  });

  it("GET /api/compliance/coverage returns 0-100 with control counts", async () => {
    const res = await (await app()).request(
      "/api/compliance/coverage?framework=soc2",
      { headers: { Authorization: `Bearer ${await ownerToken()}` } },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      total_controls: number;
      controls_with_evidence: number;
      coverage_pct: number;
    };
    expect(body.total_controls).toBe(4);
    expect(body.controls_with_evidence).toBe(2);
    expect(body.coverage_pct).toBe(50);
    expect(body.coverage_pct).toBeGreaterThanOrEqual(0);
    expect(body.coverage_pct).toBeLessThanOrEqual(100);
  });

  it("GET /api/compliance/coverage returns 0 when there are no controls", async () => {
    state.totalControls = 0;
    state.withEvidence = 0;
    const res = await (await app()).request(
      "/api/compliance/coverage",
      { headers: { Authorization: `Bearer ${await ownerToken()}` } },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { coverage_pct: number };
    expect(body.coverage_pct).toBe(0);
  });
});
