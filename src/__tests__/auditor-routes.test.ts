import { describe, it, expect, beforeEach, vi } from "vitest";

const state = vi.hoisted(() => ({
  auditors: [
    {
      id: "auditor-1",
      email: "auditor@example.com",
      role: "auditor",
      created_at: "2026-12-27T00:00:00.000Z",
      auditor_expires_at: "2027-03-27T00:00:00.000Z",
      last_login_at: null as string | null,
    },
  ],
  revoked: true,
  extended: true,
  queries: [] as string[],
}));

vi.mock("@neondatabase/serverless", async () => {
  const { mockSql } = await import("./_helpers");
  return {
    neon: () =>
      mockSql((q, values) => {
        state.queries.push(q);
        if (q.includes("FROM users") && q.includes("role = 'auditor'")) return state.auditors;
        if (q.includes("UPDATE users SET auditor_expires_at = now()")) {
          if (!state.revoked) return [];
          return [
            {
              id: String(values[0]),
              email: "auditor@example.com",
              auditor_expires_at: "2026-12-27T12:00:00.000Z",
            },
          ];
        }
        if (q.includes("auditor_expires_at = GREATEST")) {
          if (!state.extended) return [];
          return [
            {
              id: String(values[1]),
              email: "auditor@example.com",
              auditor_expires_at: "2027-04-26T00:00:00.000Z",
            },
          ];
        }
        if (q.includes("UPDATE user_sessions")) return [];
        if (q.includes("INSERT INTO audit_logs")) return [];
        return [];
      }),
  };
});

import { makeApp, mockJwt } from "./_helpers";
import { auditorTenantsRouter } from "../routes/auditor";

const ENV = { DATABASE_URL: "postgres://mock" };

async function app() {
  return makeApp("/api", auditorTenantsRouter);
}

async function adminToken() {
  return mockJwt({ userId: "admin-1", tenantId: "tenant-1", role: "admin" });
}

async function memberToken() {
  return mockJwt({ userId: "member-1", tenantId: "tenant-1", role: "member" });
}

describe("auditor routes", () => {
  beforeEach(() => {
    state.revoked = true;
    state.extended = true;
    state.queries = [];
  });

  it("GET /api/tenants/auditors returns the auditor list for an admin", async () => {
    const res = await (await app()).request(
      "/api/tenants/auditors",
      { headers: { Authorization: `Bearer ${await adminToken()}` } },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { email: string; role: string }[];
    expect(Array.isArray(body)).toBe(true);
    expect(body).toHaveLength(1);
    expect(body[0].email).toBe("auditor@example.com");
    expect(body[0].role).toBe("auditor");
  });

  it("GET /api/tenants/auditors returns 403 for a member", async () => {
    const res = await (await app()).request(
      "/api/tenants/auditors",
      { headers: { Authorization: `Bearer ${await memberToken()}` } },
      ENV
    );
    expect(res.status).toBe(403);
    const body = (await res.json()) as { error: string; code: number };
    expect(body.error).toBe("forbidden");
    expect(body.code).toBe(403);
  });

  it("DELETE /api/tenants/auditors/:id revokes an auditor", async () => {
    const res = await (await app()).request(
      "/api/tenants/auditors/auditor-1",
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${await adminToken()}` },
      },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { success: boolean; revoked: boolean };
    expect(body.success).toBe(true);
    expect(body.revoked).toBe(true);
    expect(state.queries.some((q) => q.includes("UPDATE user_sessions"))).toBe(true);
  });

  it("DELETE /api/tenants/auditors/:id returns 404 when the auditor is missing", async () => {
    state.revoked = false;
    const res = await (await app()).request(
      "/api/tenants/auditors/auditor-missing",
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${await adminToken()}` },
      },
      ENV
    );
    expect(res.status).toBe(404);
    const body = (await res.json()) as { error: string; code: number };
    expect(body.error).toBe("auditor_not_found");
    expect(body.code).toBe(404);
  });

  it("PATCH /api/tenants/auditors/:id extends access", async () => {
    const res = await (await app()).request(
      "/api/tenants/auditors/auditor-1",
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${await adminToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ extend_days: 30 }),
      },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { id: string; auditor_expires_at: string };
    expect(body.id).toBe("auditor-1");
    expect(Date.parse(body.auditor_expires_at)).toBeGreaterThan(Date.now());
    expect(state.queries.some((q) => q.includes("GREATEST"))).toBe(true);
  });
});
