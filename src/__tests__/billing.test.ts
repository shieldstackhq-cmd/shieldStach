import { describe, it, expect, afterEach, vi } from "vitest";

vi.mock("@neondatabase/serverless", () => ({
  neon: () => async () => [],
}));

import { makeApp, mockJwt } from "./_helpers";
import { billingRouter } from "../routes/billing";

const BASE_ENV = { DATABASE_URL: "postgres://mock" };

async function app() {
  return makeApp("/api/billing", billingRouter);
}

async function ownerToken() {
  return mockJwt({ userId: "user-1", tenantId: "tenant-1", role: "owner" });
}

describe("billing routes", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("POST /api/billing/checkout-session returns 200 with url for a configured tenant", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        data: { id: "txn_1", checkout: { url: "https://checkout.paddle.com/txn_1" } },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);
    const res = await (await app()).request(
      "/api/billing/checkout-session",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await ownerToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ plan: "starter" }),
      },
      {
        ...BASE_ENV,
        PADDLE_API_KEY: "test_key",
        PADDLE_PRICE_STARTER: "pri_starter",
        PADDLE_ENV: "sandbox",
      }
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { url: string; transaction_id: string };
    expect(body.url).toBe("https://checkout.paddle.com/txn_1");
    expect(body.transaction_id).toBe("txn_1");
    expect(fetchMock).toHaveBeenCalled();
  });

  it("POST /api/billing/checkout-session returns 503 when PADDLE_API_KEY is unset", async () => {
    const res = await (await app()).request(
      "/api/billing/checkout-session",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await ownerToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ plan: "starter" }),
      },
      BASE_ENV
    );
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error: string; code: number };
    expect(body.error).toBe("billing_not_configured");
    expect(body.code).toBe(503);
  });

  it("POST /api/billing/checkout-session returns 400 for an invalid plan", async () => {
    const res = await (await app()).request(
      "/api/billing/checkout-session",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await ownerToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ plan: "free" }),
      },
      {
        ...BASE_ENV,
        PADDLE_API_KEY: "test_key",
        PADDLE_PRICE_STARTER: "pri_starter",
      }
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: string; code: number };
    expect(body.error).toBe("invalid_plan");
    expect(body.code).toBe(400);
  });

  it("POST /api/billing/checkout-session returns 503 when the price is not configured", async () => {
    const res = await (await app()).request(
      "/api/billing/checkout-session",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${await ownerToken()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ plan: "growth" }),
      },
      { ...BASE_ENV, PADDLE_API_KEY: "test_key" }
    );
    expect(res.status).toBe(503);
    const body = (await res.json()) as { error: string; code: number };
    expect(body.error).toBe("paddle_price_not_configured");
    expect(body.code).toBe(503);
  });
});
