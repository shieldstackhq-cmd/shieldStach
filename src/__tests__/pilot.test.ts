import { describe, it, expect, beforeEach, vi } from "vitest";

const state = vi.hoisted(() => ({
  tenant: { id: "tenant-1", plan: "free", pilot_ends_at: null as string | null },
  prior: [] as { id: string }[],
}));

vi.mock("@neondatabase/serverless", async () => {
  const { mockSql } = await import("./_helpers");
  return {
    neon: () =>
      mockSql((q, values) => {
        if (q.includes("SELECT id, plan, pilot_ends_at FROM tenants WHERE id")) return [state.tenant];
        if (q.includes("SELECT id FROM pilot_activations WHERE tenant_id")) return state.prior;
        if (q.includes("SELECT plan, pilot_ends_at FROM tenants WHERE id")) return [state.tenant];
        if (q.includes("UPDATE tenants SET plan = 'growth'")) {
          state.tenant = { ...state.tenant, plan: "growth", pilot_ends_at: String(values[0]) };
          return [];
        }
        if (q.includes("INSERT INTO pilot_activations")) {
          state.prior.push({ id: "pilot-1" });
          return [];
        }
        if (q.includes("INSERT INTO audit_logs")) return [];
        return [];
      }),
  };
});

import { makeApp, mockJwt } from "./_helpers";
import { pilotRouter } from "../routes/pilot";

const ENV = { DATABASE_URL: "postgres://mock" };

async function app() {
  return makeApp("/api/pilot", pilotRouter, { auth: true });
}

async function ownerToken() {
  return mockJwt({ userId: "user-1", tenantId: "tenant-1", role: "owner" });
}

describe("pilot routes", () => {
  beforeEach(() => {
    state.tenant = { id: "tenant-1", plan: "free", pilot_ends_at: null };
    state.prior = [];
  });

  it("POST /api/pilot/activate returns 200 for a fresh tenant", async () => {
    const res = await (await app()).request(
      "/api/pilot/activate",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await ownerToken()}`,
          "cf-connecting-ip": "10.0.0.1",
        },
      },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { activated: boolean; plan: string; ends_at: string };
    expect(body.activated).toBe(true);
    expect(body.plan).toBe("growth");
    expect(Date.parse(body.ends_at)).toBeGreaterThan(Date.now());
    expect(state.tenant.plan).toBe("growth");
  });

  it("POST /api/pilot/activate returns 409 for an already-active pilot", async () => {
    state.tenant = {
      id: "tenant-1",
      plan: "growth",
      pilot_ends_at: new Date(Date.now() + 10 * 86400000).toISOString(),
    };
    const res = await (await app()).request(
      "/api/pilot/activate",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await ownerToken()}`,
          "cf-connecting-ip": "10.0.0.2",
        },
      },
      ENV
    );
    expect(res.status).toBe(409);
    const body = (await res.json()) as { error: string; code: number };
    expect(body.error).toBe("pilot_already_active");
    expect(body.code).toBe(409);
  });

  it("POST /api/pilot/activate returns 409 for an already-used pilot", async () => {
    state.prior = [{ id: "pilot-old" }];
    const res = await (await app()).request(
      "/api/pilot/activate",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await ownerToken()}`,
          "cf-connecting-ip": "10.0.0.3",
        },
      },
      ENV
    );
    expect(res.status).toBe(409);
    const body = (await res.json()) as { error: string; code: number };
    expect(body.error).toBe("pilot_already_used");
    expect(body.code).toBe(409);
  });

  it("GET /api/pilot/status returns active:true for an active pilot", async () => {
    state.tenant = {
      id: "tenant-1",
      plan: "growth",
      pilot_ends_at: new Date(Date.now() + 5 * 86400000).toISOString(),
    };
    state.prior = [{ id: "pilot-1" }];
    const res = await (await app()).request(
      "/api/pilot/status",
      { headers: { Authorization: `Bearer ${await ownerToken()}` } },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      active: boolean;
      plan: string;
      days_remaining: number;
      used: boolean;
    };
    expect(body.active).toBe(true);
    expect(body.plan).toBe("growth");
    expect(body.used).toBe(true);
    expect(body.days_remaining).toBeGreaterThan(0);
  });

  it("GET /api/pilot/status returns active:false for a tenant without a pilot", async () => {
    const res = await (await app()).request(
      "/api/pilot/status",
      { headers: { Authorization: `Bearer ${await ownerToken()}` } },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { active: boolean; plan: string; used: boolean };
    expect(body.active).toBe(false);
    expect(body.plan).toBe("free");
    expect(body.used).toBe(false);
  });
});
