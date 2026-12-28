import { describe, it, expect, beforeAll } from "vitest";

// vitest sets BASE_URL=/ internally; use WORKERS_URL or a full URL instead
function getBaseUrl(): string {
  const candidates = [
    process.env.WORKERS_URL,
    process.env.API_BASE_URL,
    process.env.NEXT_PUBLIC_API_URL,
  ];
  for (const c of candidates) {
    if (c && c.startsWith("http")) return c;
  }
  return "http://localhost:8787";
}
const BASE_URL = getBaseUrl();

// Use URL constructor to properly join base + path
async function post(path: string, body: any, token?: string): Promise<{ status: number; data: any }> {
  const url = new URL(path, BASE_URL).href;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function get(path: string, token?: string): Promise<{ status: number; data: any }> {
  const url = new URL(path, BASE_URL).href;
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(url, { headers });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

describe("E2E Demo — 6 steps against live Workers URL", () => {
  let tokenA = "";
  let tenantIdA = "";
  let scanId = "";

  it("Step 1: POST /api/auth/signup → 201 {token, tenantId}", async () => {
    const email = `demo-a-${Date.now()}@shieldstack.dev`;
    const { status, data } = await post("/api/auth/signup", {
      email,
      password: "DemoPass123!",
      tenant_name: "Demo Tenant A",
    });
    console.log("Step 1 status:", status, "body keys:", Object.keys(data));
    expect(status).toBe(201);
    expect(data.token).toBeDefined();
    expect(data.tenantId).toBeDefined();
    expect(data.token.split(".").length).toBe(3);
    tokenA = data.token;
    tenantIdA = data.tenantId;
  });

  it("Step 2: POST /api/auth/login → 200 {token}", async () => {
    const email = `demo-a-${Date.now()}@shieldstack.dev`;
    await post("/api/auth/signup", {
      email,
      password: "DemoPass123!",
      tenant_name: "Demo Tenant Login",
    });
    const { status, data } = await post("/api/auth/login", {
      email,
      password: "DemoPass123!",
    });
    console.log("Step 2 status:", status, "body keys:", Object.keys(data));
    expect(status).toBe(200);
    expect(data.token).toBeDefined();
  });

  it("Step 3: POST /api/scans {target_url: https://example.com} → 202 {scanId}", async () => {
    const { status, data } = await post("/api/scans", {
      target_url: "https://example.com",
    }, tokenA);
    console.log("Step 3 status:", status, "body keys:", Object.keys(data));
    expect(status).toBe(202);
    expect(data.scanId).toBeDefined();
    scanId = data.scanId;
  });

  it("Step 4: Poll GET /api/scans/:id → complete/partial with findings", async () => {
    let status = "running";
    let findings: any[] = [];
    let attempts = 0;
    const maxAttempts = 30; // 60s max at 2s intervals
    while (attempts < maxAttempts && (status === "running" || status === "pending")) {
      await new Promise((r) => setTimeout(r, 2000));
      const { data } = await get(`/api/scans/${scanId}`, tokenA);
      status = data.status;
      findings = data.findings || [];
      attempts++;
      console.log(`Step 4 poll ${attempts}: status=${status} findings=${findings.length}`);
    }
    expect(["complete", "partial"]).toContain(status);
    expect(Array.isArray(findings)).toBe(true);
    expect(findings.length).toBeGreaterThanOrEqual(1);
    for (const f of findings) {
      expect(f.severity).toBeDefined();
      expect(f.owasp_category).toBeDefined();
      expect(f.endpoint).toBeDefined();
      expect(f.fix_suggestion).toBeDefined();
    }
  });

  it("Step 5: GET /api/questionnaire/answers?framework=soc2 → seeded list", async () => {
    const { status, data } = await get("/api/questionnaire/answers?framework=soc2", tokenA);
    console.log("Step 5 status:", status, "count:", Array.isArray(data) ? data.length : 0);
    expect(status).toBe(200);
    expect(Array.isArray(data)).toBe(true);
    expect(data.length).toBeGreaterThanOrEqual(1);
    for (const a of data) {
      expect(a.confidence_score).toBeGreaterThanOrEqual(0);
      expect(a.confidence_score).toBeLessThanOrEqual(100);
      expect(a.source).toBe("template");
    }
  });

  it("Step 6: Tenant isolation — tenant B GETs tenant A scanId → 404", async () => {
    const emailB = `demo-b-${Date.now()}@shieldstack.dev`;
    const signupB = await post("/api/auth/signup", {
      email: emailB,
      password: "DemoPass123!",
      tenant_name: "Demo Tenant B",
    });
    const tokenB = signupB.data.token;
    const { status, data } = await get(`/api/scans/${scanId}`, tokenB);
    console.log("Step 6 status:", status, "body:", JSON.stringify(data).slice(0, 200));
    expect(status).toBe(404);
    expect(status).not.toBe(403);
    expect(status).not.toBe(200);
  });

  it("Unauthenticated GET /api/scans → 401", async () => {
    const { status } = await get("/api/scans");
    console.log("Unauth status:", status);
    expect(status).toBe(401);
  });

  it("GET /api/scans/00000000-0000-0000-0000-000000000000 → 404 or 400 (not 500)", async () => {
    const { status } = await get("/api/scans/00000000-0000-0000-0000-000000000000", tokenA);
    console.log("Invalid UUID status:", status);
    expect(status).not.toBe(500);
    expect([400, 404]).toContain(status);
  });
});