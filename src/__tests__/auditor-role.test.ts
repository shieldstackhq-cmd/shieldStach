import { describe, it, expect, vi, beforeEach } from "vitest";

const state = vi.hoisted(() => ({
  auditorExpired: false,
  auditorId: "auditor-1",
  tenantId: "tenant-owner-1",
}));

function makeSql() {
  return (strings: TemplateStringsArray, ...values: any[]) => {
    const q = strings.join(" ");
    if (q.includes("SELECT role, auditor_expires_at FROM users WHERE id")) {
      return Promise.resolve([
        {
          role: "auditor",
          auditor_expires_at: state.auditorExpired
            ? new Date(Date.now() - 3600000).toISOString()
            : new Date(Date.now() + 86400000).toISOString(),
        },
      ]);
    }
    if (q.includes("FROM tenants WHERE id")) {
      return Promise.resolve([{ name: "Acme", plan: "growth" }]);
    }
    if (q.includes("FROM users") && q.includes("role = 'auditor'")) {
      return Promise.resolve([
        {
          id: state.auditorId,
          email: "auditor-test@example.com",
          role: "auditor",
          created_at: "2026-12-27T00:00:00.000Z",
          auditor_expires_at: "2027-03-27T00:00:00.000Z",
          last_login_at: null,
        },
      ]);
    }
    if (q.includes("UPDATE users SET auditor_expires_at = now()")) {
      return Promise.resolve([
        { id: state.auditorId, email: "auditor-test@example.com", auditor_expires_at: "2026-12-27T12:00:00.000Z" },
      ]);
    }
    if (q.includes("FROM security_scans")) return Promise.resolve([]);
    if (q.includes("INSERT INTO user_sessions") || q.includes("UPDATE user_sessions")) return Promise.resolve([]);
    if (q.includes("INSERT INTO audit_logs")) return Promise.resolve([]);
    return Promise.resolve([]);
  };
}

vi.mock("@neondatabase/serverless", () => ({
  neon: () => {
    const fn: any = makeSql();
    fn.query = async () => [];
    return fn;
  },
}));

vi.mock("../lib/db", () => ({
  sql: (strings: TemplateStringsArray, ...values: any[]) => makeSql()(strings, ...values),
  query: async () => [],
}));

import app from "../index";
import { signJWT } from "../middleware/auth";

const ENV = { DATABASE_URL: "postgres://mock" };

async function auditorToken() {
  return signJWT({ userId: "auditor-user-1", tenantId: "tenant-1", role: "auditor" });
}

async function ownerToken() {
  return signJWT({ userId: "owner-user-1", tenantId: state.tenantId, role: "owner" });
}

describe("auditor role", () => {
  beforeEach(() => {
    state.auditorExpired = false;
  });

  it("allows auditor token on GET /api/scans", async () => {
    const res = await app.request(
      "/api/scans",
      { headers: { Authorization: `Bearer ${await auditorToken()}` } },
      ENV
    );
    expect(res.status).toBe(200);
  });

  it("blocks auditor token on POST /api/scans with 403 auditor_read_only", async () => {
    const res = await app.request(
      "/api/scans",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await auditorToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ target_url: "https://example.com" }),
      },
      ENV
    );
    expect(res.status).toBe(403);
    const body: any = await res.json();
    expect(body.error).toBe("auditor_read_only");
    expect(body.code).toBe(403);
  });

  it("blocks auditor token on GET /api/billing/status with 403", async () => {
    const res = await app.request(
      "/api/billing/status",
      { headers: { Authorization: `Bearer ${await auditorToken()}` } },
      ENV
    );
    expect(res.status).toBe(403);
    const body: any = await res.json();
    expect(body.error).toBe("auditor_read_only");
    expect(body.code).toBe(403);
  });

  it("returns 401 auditor_access_expired for an expired auditor", async () => {
    state.auditorExpired = true;
    const res = await app.request(
      "/api/scans",
      { headers: { Authorization: `Bearer ${await auditorToken()}` } },
      ENV
    );
    expect(res.status).toBe(401);
    const body: any = await res.json();
    expect(body.error).toBe("auditor_access_expired");
    expect(body.code).toBe(401);
  });

  it("lets an owner invite, list, and revoke an auditor", async () => {
    const token = await ownerToken();
    const invite = await app.request(
      "/api/tenants/auditors/invite",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ auditor_email: "auditor-test@example.com" }),
      },
      ENV
    );
    expect(invite.status).toBe(200);
    const inviteBody: any = await invite.json();
    expect(inviteBody.invite_url).toContain("https://shieldex.dev/auditor/accept?token=");
    expect(inviteBody.email_sent).toBe(false);

    const list = await app.request(
      "/api/tenants/auditors",
      { headers: { Authorization: `Bearer ${token}` } },
      ENV
    );
    expect(list.status).toBe(200);
    const listBody: any = await list.json();
    expect(Array.isArray(listBody)).toBe(true);
    expect(listBody[0].email).toBe("auditor-test@example.com");

    const revoke = await app.request(
      "/api/tenants/auditors/auditor-1",
      { method: "DELETE", headers: { Authorization: `Bearer ${token}` } },
      ENV
    );
    expect(revoke.status).toBe(200);
    const revokeBody: any = await revoke.json();
    expect(revokeBody.success).toBe(true);
    expect(revokeBody.revoked).toBe(true);
  });
});
