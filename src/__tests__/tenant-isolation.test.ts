import { describe, it, expect, vi, beforeEach } from "vitest";

const mockState = vi.hoisted(() => ({
  recorded: [] as { q: string; values: any[] }[],
  rows: [] as any[],
}));

function makeSql() {
  return (strings: TemplateStringsArray, ...values: any[]) => {
    const q = strings.join(" ");
    mockState.recorded.push({ q, values });
    if (q.includes("SELECT answer_text FROM questionnaire_answers")) return Promise.resolve([]);
    if (q.includes("INSERT INTO questionnaire_answers")) return Promise.resolve([{ id: "answer-1" }]);
    return Promise.resolve(mockState.rows);
  };
}

vi.mock("@neondatabase/serverless", () => ({
  neon: () => makeSql(),
}));

vi.mock("../lib/db", () => ({
  sql: (strings: TemplateStringsArray, ...values: any[]) => makeSql()(strings, ...values),
  query: async (sqlText: string, params: any[]) => {
    mockState.recorded.push({ q: sqlText, values: params });
    return [];
  },
}));

import { Hono } from "hono";
import { signJWT } from "../middleware/auth";
import { scansRouter } from "../routes/scans";
import { questionnaireRouter } from "../routes/questionnaire";
import { complianceRouter } from "../routes/compliance";
import { trustRouter } from "../routes/trust";

const ENV = { DATABASE_URL: "postgres://mock" };

async function tokenFor(tenantId: string) {
  return signJWT({ userId: "user-a", tenantId, role: "owner" });
}

function makeApp(path: string, router: any) {
  const app = new Hono();
  app.route(path, router);
  return app;
}

describe("tenant isolation", () => {
  beforeEach(() => {
    mockState.recorded.length = 0;
    mockState.rows = [];
  });

  it("scans list is filtered by the caller tenant", async () => {
    const app = makeApp("/api/scans", scansRouter);
    const res = await app.request(
      "/api/scans",
      { headers: { Authorization: `Bearer ${await tokenFor("tenant-A")}` } },
      ENV
    );
    expect(res.status).toBe(200);
    const q = mockState.recorded.find((r) => r.q.includes("FROM security_scans"));
    expect(q).toBeTruthy();
    expect(q!.q).toContain("tenant_id");
    expect(q!.values).toContain("tenant-A");
  });

  it("scans detail returns 404 for a cross-tenant scan", async () => {
    mockState.rows = [{ id: "scan-1", tenant_id: "tenant-B", status: "complete" }];
    const app = makeApp("/api/scans", scansRouter);
    const res = await app.request(
      "/api/scans/scan-1",
      { headers: { Authorization: `Bearer ${await tokenFor("tenant-A")}` } },
      ENV
    );
    expect(res.status).toBe(404);
  });

  it("scan create rejects missing target URL", async () => {
    const app = makeApp("/api/scans", scansRouter);
    const res = await app.request(
      "/api/scans",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await tokenFor("tenant-A")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      },
      ENV
    );
    expect(res.status).toBe(400);
  });

  it("questionnaire answers passes tenantId as the first query param", async () => {
    const app = makeApp("/api/questionnaire", questionnaireRouter);
    const res = await app.request(
      "/api/questionnaire/answers",
      { headers: { Authorization: `Bearer ${await tokenFor("tenant-A")}` } },
      ENV
    );
    expect(res.status).toBe(200);
    const q = mockState.recorded.find((r) => r.q.includes("questionnaire_answers"));
    expect(q).toBeTruthy();
    expect(q!.q).toContain("tenant_id");
    expect(q!.values[0]).toBe("tenant-A");
  });

  it("questionnaire answer writes with the caller tenantId", async () => {
    mockState.rows = [{ id: "answer-1" }];
    const app = makeApp("/api/questionnaire", questionnaireRouter);
    const res = await app.request(
      "/api/questionnaire/answer",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await tokenFor("tenant-A")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ question_text: "Do you have SOC 2?", framework: "soc2" }),
      },
      ENV
    );
    expect(res.status).toBe(200);
    const q = mockState.recorded.find((r) => r.q.includes("INSERT INTO questionnaire_answers"));
    expect(q).toBeTruthy();
    expect(q!.values[0]).toBe("tenant-A");
  });

  it("compliance tasks list is filtered by the caller tenant", async () => {
    const app = makeApp("/api/compliance", complianceRouter);
    const res = await app.request(
      "/api/compliance/tasks",
      { headers: { Authorization: `Bearer ${await tokenFor("tenant-A")}` } },
      ENV
    );
    expect(res.status).toBe(200);
    const q = mockState.recorded.find((r) => r.q.includes("FROM compliance_tasks"));
    expect(q).toBeTruthy();
    expect(q!.q).toContain("tenant_id");
    expect(q!.values).toContain("tenant-A");
  });

  it("compliance task update is scoped to the caller tenant", async () => {
    const app = makeApp("/api/compliance", complianceRouter);
    const res = await app.request(
      "/api/compliance/tasks/task-1",
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${await tokenFor("tenant-A")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "done" }),
      },
      ENV
    );
    expect(res.status).toBe(200);
    const q = mockState.recorded.find((r) => r.q.includes("UPDATE compliance_tasks"));
    expect(q).toBeTruthy();
    expect(q!.q).toContain("tenant_id");
    expect(q!.values).toContain("tenant-A");
  });

  it("trust events list is filtered by the caller tenant", async () => {
    const app = makeApp("/api/trust", trustRouter);
    const res = await app.request(
      "/api/trust/events",
      { headers: { Authorization: `Bearer ${await tokenFor("tenant-A")}` } },
      ENV
    );
    expect(res.status).toBe(200);
    const q = mockState.recorded.find((r) => r.q.includes("FROM trust_events"));
    expect(q).toBeTruthy();
    expect(q!.q).toContain("tenant_id");
    expect(q!.values).toContain("tenant-A");
  });
});
