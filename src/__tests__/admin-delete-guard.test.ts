import { describe, it, expect, vi, beforeEach } from "vitest";
import { Hono } from "hono";

const state = vi.hoisted(() => ({
  callerTenant: "other-tenant",
  superCount: 2,
  tenantSuper: 0,
}));

vi.mock("@neondatabase/serverless", () => ({
  neon: () => (strings: TemplateStringsArray, ..._values: any[]) => {
    const q = strings.join(" ");
    if (q.includes("is_superadmin FROM users WHERE id")) {
      return Promise.resolve([{ id: "admin-1", email: "a@b.c", is_superadmin: true }]);
    }
    if (q.includes("FROM tenants WHERE id")) {
      return Promise.resolve([{ id: "t1", name: "Acme" }]);
    }
    if (q.includes("tenant_id FROM users WHERE id")) {
      return Promise.resolve([{ tenant_id: state.callerTenant }]);
    }
    if (q.includes("is_superadmin = true") && q.includes("tenant_id")) {
      return Promise.resolve([{ c: state.tenantSuper }]);
    }
    if (q.includes("is_superadmin = true")) {
      return Promise.resolve([{ c: state.superCount }]);
    }
    return Promise.resolve([]);
  },
}));

import { adminRouter } from "../routes/admin";

const ENV = { DATABASE_URL: "postgres://mock" };

function makeApp() {
  const app = new Hono<{ Variables: { userId: string } }>();
  app.use("*", async (c, next) => {
    c.set("userId", "admin-1");
    await next();
  });
  app.route("/", adminRouter as any);
  return app;
}

async function deleteTenant(app: ReturnType<typeof makeApp>, body: any) {
  return app.request(
    "/tenants/t1",
    {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    },
    ENV
  );
}

describe("admin tenant delete guards", () => {
  beforeEach(() => {
    state.callerTenant = "other-tenant";
    state.superCount = 2;
    state.tenantSuper = 0;
  });

  it("rejects wrong confirmation string", async () => {
    const res = await deleteTenant(makeApp(), { confirm: "wrong" });
    expect(res.status).toBe(400);
    const body: any = await res.json();
    expect(body.error).toBe("confirmation_mismatch");
  });

  it("rejects deleting the caller's own tenant", async () => {
    state.callerTenant = "t1";
    const res = await deleteTenant(makeApp(), { confirm: "DELETE Acme" });
    expect(res.status).toBe(400);
    const body: any = await res.json();
    expect(body.error).toBe("cannot_delete_own_tenant");
  });

  it("rejects deleting the last superadmin tenant", async () => {
    state.superCount = 1;
    state.tenantSuper = 1;
    const res = await deleteTenant(makeApp(), { confirm: "DELETE Acme" });
    expect(res.status).toBe(400);
    const body: any = await res.json();
    expect(body.error).toBe("cannot_delete_last_superadmin");
  });
});
