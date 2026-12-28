import { describe, it, expect, beforeEach, vi } from "vitest";

const state = vi.hoisted(() => ({
  scanResult: { findings: [] as unknown[], status: "complete" },
  vendor: null as Record<string, unknown> | null,
  queries: [] as { q: string; values: unknown[] }[],
}));

vi.mock("../lib/scanner", () => ({
  runScanner: vi.fn(async () => state.scanResult),
}));

vi.mock("@neondatabase/serverless", async () => {
  const { mockSql } = await import("./_helpers");
  return {
    neon: () =>
      mockSql((q, values) => {
        state.queries.push({ q, values });
        if (q.includes("INSERT INTO vendors")) {
          const row = {
            id: "vendor-1",
            tenant_id: values[0],
            name: values[1],
            domain: values[2],
            category: values[3],
            risk_level: values[4],
            findings_summary: values[6],
          };
          state.vendor = row;
          return [row];
        }
        if (q.includes("UPDATE vendors SET sub_processors")) {
          if (state.vendor) {
            state.vendor = {
              ...state.vendor,
              sub_processors: JSON.parse(String(values[0])),
            };
          }
          return [];
        }
        if (q.includes("SELECT * FROM vendors WHERE id")) {
          return state.vendor ? [state.vendor] : [];
        }
        if (q.includes("DELETE FROM vendors")) return [];
        return [];
      }),
  };
});

import { makeApp, mockJwt } from "./_helpers";
import { vendorsRouter } from "../routes/vendors";

const ENV = { DATABASE_URL: "postgres://mock" };

async function app() {
  return makeApp("/api/vendors", vendorsRouter);
}

async function ownerToken() {
  return mockJwt({ userId: "user-1", tenantId: "tenant-1", role: "owner" });
}

describe("vendors routes", () => {
  beforeEach(() => {
    state.scanResult = { findings: [], status: "complete" };
    state.vendor = null;
    state.queries = [];
  });

  it("POST /api/vendors creates a vendor for valid input", async () => {
    const res = await (await app()).request(
      "/api/vendors",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await ownerToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: "Acme Cloud", domain: "acme.example", category: "infra" }),
      },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      name: string;
      domain: string;
      risk_level: string;
    };
    expect(body.name).toBe("Acme Cloud");
    expect(body.domain).toBe("acme.example");
    expect(body.risk_level).toBe("low");
  });

  it("POST /api/vendors returns 400 for a bad domain", async () => {
    const res = await (await app()).request(
      "/api/vendors",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await ownerToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: "Acme Cloud", domain: "" }),
      },
      ENV
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string; code: number };
    expect(body.error).toBe("Invalid input");
    expect(body.code).toBe(400);
  });

  it("PATCH /api/vendors/:id returns 200 for sub_processors", async () => {
    state.vendor = {
      id: "vendor-1",
      tenant_id: "tenant-1",
      name: "Acme Cloud",
      domain: "acme.example",
    };
    const res = await (await app()).request(
      "/api/vendors/vendor-1",
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${await ownerToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ sub_processors: ["Stripe", "Cloudflare"] }),
      },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { sub_processors: string[] };
    expect(body.sub_processors).toEqual(["Stripe", "Cloudflare"]);
    const update = state.queries.find((r) => r.q.includes("UPDATE vendors SET sub_processors"));
    expect(update).toBeTruthy();
    expect(update!.q).toContain("tenant_id");
    expect(update!.values).toContain("tenant-1");
  });

  it("DELETE /api/vendors/:id returns 200", async () => {
    const res = await (await app()).request(
      "/api/vendors/vendor-1",
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${await ownerToken()}` },
      },
      ENV
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { success: boolean };
    expect(body.success).toBe(true);
  });
});
