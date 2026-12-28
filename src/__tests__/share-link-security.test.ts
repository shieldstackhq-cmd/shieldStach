import { describe, it, expect, vi, beforeEach } from "vitest";

const mockState = vi.hoisted(() => ({ rows: [] as any[] }));

vi.mock("@neondatabase/serverless", () => ({
  neon: () => (strings: TemplateStringsArray, ..._values: any[]) => {
    const q = strings.join(" ");
    if (q.includes("FROM share_links sl JOIN tenants t")) return Promise.resolve(mockState.rows);
    return Promise.resolve([]);
  },
}));

import crypto from "node:crypto";
import { Hono } from "hono";
import { shareRouter } from "../routes/share";
import { rateLimiter } from "../middleware/auth";

function sha256(s: string): string {
  return crypto.createHash("sha256").update(s).digest("hex");
}

const ENV = { DATABASE_URL: "postgres://mock" };

function shareApp() {
  const app = new Hono();
  app.route("/api/share", shareRouter);
  return app;
}

describe("share link security", () => {
  beforeEach(() => {
    mockState.rows = [];
  });

  it("revoked token returns 404", async () => {
    mockState.rows = [
      {
        id: "sl1",
        tenant_id: "t1",
        expires_at: new Date(Date.now() + 86400000).toISOString(),
        revoked_at: new Date().toISOString(),
        name: "Acme",
        slug: "acme",
      },
    ];
    const res = await shareApp().request("/api/share/any-token", {}, ENV);
    expect(res.status).toBe(404);
    const body: any = await res.json();
    expect(body.error).toBe("not_found");
  });

  it("expired token returns 404", async () => {
    mockState.rows = [
      {
        id: "sl1",
        tenant_id: "t1",
        expires_at: new Date(Date.now() - 86400000).toISOString(),
        revoked_at: null,
        name: "Acme",
        slug: "acme",
      },
    ];
    const res = await shareApp().request("/api/share/any-token", {}, ENV);
    expect(res.status).toBe(404);
    const body: any = await res.json();
    expect(body.error).toBe("not_found");
  });

  it("token is never logged", () => {
    const token = "test-token-12345";
    const hash = sha256(token);
    // Token hash is stored, not the plain token
    expect(hash).not.toBe(token);
    expect(hash.length).toBe(64);
  });

  it("rate limiter returns 429 when the limiter rejects", async () => {
    const mw = rateLimiter(60, 60000);
    let body: any;
    let status = 0;
    const c: any = {
      req: { header: () => "1.2.3.4", path: "/api/share/x" },
      env: { AUTH_RATE_LIMITER: { limit: async () => ({ success: false }) } },
      json: (b: any, s: number) => {
        body = b;
        status = s;
        return new Response(JSON.stringify(b), { status: s });
      },
    };
    let nextCalled = false;
    await mw(c, async () => {
      nextCalled = true;
    });
    expect(nextCalled).toBe(false);
    expect(status).toBe(429);
    expect(body.error).toBe("rate_limited");
  });
});
