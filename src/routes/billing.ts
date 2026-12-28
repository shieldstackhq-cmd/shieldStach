// Paddle checkout session, webhook, portal, and billing status routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware } from "../middleware/auth";
import { z } from "zod";

const router = new Hono<{ Variables: { tenantId: string; userId: string; role: string; scopes: string[]; mfa_verified: boolean } }>();

function apiBase(env: { DATABASE_URL: string; PADDLE_API_KEY?: string; PADDLE_PRICE_GROWTH?: string; PADDLE_WEBHOOK_SECRET?: string; PADDLE_ENV?: string; PADDLE_PRICE_STARTER?: string }): string {
  const e = env.PADDLE_ENV === "live" ? "live" : "sandbox";
  return e === "live" ? "https://api.paddle.com" : "https://sandbox-api.paddle.com";
}

// POST /api/billing/checkout-session {plan}
router.post("/checkout-session", authMiddleware, async (c) => {
  const env = c.env as { DATABASE_URL: string; PADDLE_API_KEY?: string; PADDLE_PRICE_GROWTH?: string; PADDLE_WEBHOOK_SECRET?: string; PADDLE_ENV?: string; PADDLE_PRICE_STARTER?: string };
  const paddleKey = env.PADDLE_API_KEY;
  if (!paddleKey) {
    return c.json({ error: "billing_not_configured", code: 503 }, 503);
  }
  const tenantId = c.get("tenantId");
  const body = await c.req.json() as { plan: string };
  const plan = body.plan;

  if (plan === "enterprise") {
    return c.json({ error: "enterprise_contact_founder", code: 400 }, 400);
  }
  if (plan !== "starter" && plan !== "growth") {
    return c.json({ error: "invalid_plan", code: 400 }, 400);
  }

  const priceId = plan === "starter" ? env.PADDLE_PRICE_STARTER : env.PADDLE_PRICE_GROWTH;
  if (!priceId) {
    return c.json({ error: "paddle_price_not_configured", code: 503 }, 503);
  }

  const base = apiBase(env);
  const res = await fetch(`${base}/transactions`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${paddleKey}`,
      "Content-Type": "application/json",
      "Paddle-Version": "1",
    },
    body: JSON.stringify({
      items: [{ price_id: priceId, quantity: 1 }],
      custom_data: { tenant_id: tenantId, plan },
    }),
  });
  const data = await res.json();
  const txnId = data?.data?.id; // Paddle transaction id (txn_...)
  if (!res.ok || !txnId) {
    const detail = data?.error?.detail || data?.error?.message || data?.detail || data;
    return c.json({ error: "paddle_error", detail, code: 502 }, 502);
  }

  // Use data.checkout.url from the POST response when present to avoid a
  // second Paddle API call. Only fetch the transaction back when it is missing.
  // The default payment link (https://shieldex.dev/dashboard?_ptxn=...) is not
  // a Paddle-hosted URL and must not be returned as `url`.
  let checkoutUrl = data?.data?.checkout?.url;
  let txnStatus: number | null = res.status;
  let txnData: any = data;
  if (typeof checkoutUrl !== "string" || !checkoutUrl) {
    const txnRes = await fetch(`${base}/transactions/${txnId}`, {
      headers: {
        "Authorization": `Bearer ${paddleKey}`,
        "Paddle-Version": "1",
      },
    });
    txnStatus = txnRes.status;
    txnData = await txnRes.json().catch(() => null);
    checkoutUrl = txnData?.data?.checkout?.url;
  }
  const isPaddleHosted = (() => {
    if (typeof checkoutUrl !== "string" || !checkoutUrl) return false;
    try {
      const host = new URL(checkoutUrl).hostname.toLowerCase();
      const hosts = [
        "checkout.paddle.com",
        "sandbox-checkout.paddle.com",
        "buy.paddle.com",
        "sandbox-buy.paddle.com",
        "pay.paddle.io",
      ];
      return hosts.some((h) => host === h || host.endsWith(`.${h}`));
    } catch {
      return false;
    }
  })();

  if (isPaddleHosted) {
    return c.json({ url: checkoutUrl, transaction_id: txnId });
  }

  console.error(
    "paddle_checkout_url_not_hosted",
    JSON.stringify({ status: txnStatus, body: txnData, create_status: res.status, create_body: data })
  );

  if (typeof checkoutUrl !== "string" || !checkoutUrl) {
    return c.json(
      {
        error: "paddle_checkout_url_missing",
        detail: "paddle_checkout_url_missing",
        transaction_id: txnId,
        code: 502,
      },
      502
    );
  }

  // Paddle returned only the default payment link (for example
  // https://shieldex.dev/dashboard?_ptxn=...). Do not return it as `url`.
  // Keep transaction_id so the frontend overlay path can open Checkout.
  return c.json({ url: null, transaction_id: txnId });
});

// POST /api/billing/webhook - verify Paddle signature
router.post("/webhook", async (c) => {
  const env = c.env as { DATABASE_URL: string; PADDLE_API_KEY?: string; PADDLE_PRICE_GROWTH?: string; PADDLE_WEBHOOK_SECRET?: string; PADDLE_ENV?: string; PADDLE_PRICE_STARTER?: string };
  const webhookSecret = env.PADDLE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return c.json({ error: "webhook_secret_not_configured", code: 503 }, 503);
  }
  const rawBody = await c.req.text();
  const sigHeader = c.req.header("Paddle-Signature") || "";

  // Parse ts=...;h1=...
  const parts: Record<string, string> = {};
  for (const seg of sigHeader.split(";")) {
    const [k, v] = seg.split("=");
    if (k && v) parts[k] = v;
  }
  const ts = parts.ts;
  const h1 = parts.h1;
  if (!ts || !h1) {
    return c.json({ error: "invalid_signature", code: 401 }, 401);
  }

  // Compute HMAC-SHA256(secret, `${ts}:${rawBody}`)
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw", encoder.encode(webhookSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(`${ts}:${rawBody}`));
  const macHex = Array.from(new Uint8Array(mac)).map(b => b.toString(16).padStart(2, "0")).join("");

  // Constant-time compare
  let mismatch = macHex.length !== h1.length;
  for (let i = 0; i < Math.max(macHex.length, h1.length); i++) {
    if (macHex.charCodeAt(i) !== h1.charCodeAt(i)) mismatch = true;
  }
  if (mismatch) {
    return c.json({ error: "invalid_signature", code: 401 }, 401);
  }

  let event: Record<string, unknown> = {} as Record<string, unknown>;
  try {
    event = JSON.parse(rawBody);
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "invalid_payload", code: 400 }, 400);
  }

  const sql = neon(env.DATABASE_URL);
  const eventType = (event.event_type || event.type) as string;
  const data = (event.data || {}) as Record<string, unknown>;

  if (eventType === "subscription.activated" || eventType === "subscription.created" || eventType === "transaction.completed") {
    const customData = (data.custom_data || {}) as Record<string, unknown>; const tenantId = customData.tenant_id;
    const plan = customData.plan;
    const customerId = data.customer_id as string | undefined;
    if (tenantId && plan) {
      await sql`UPDATE tenants SET plan = ${plan}, paddle_customer_id = ${customerId || null}, pilot_ends_at = NULL WHERE id = ${tenantId}`;
    }
  } else if (eventType === "subscription.canceled" || eventType === "subscription.paused") {
    const customerId = data.customer_id as string | undefined;
    if (customerId) {
      await sql`UPDATE tenants SET plan = 'free' WHERE paddle_customer_id = ${customerId}`;
    }
  } else if (eventType === "transaction.payment_failed") {
    // Log to audit_logs, no plan change
    const customData = (data.custom_data || {}) as Record<string, unknown>; const tenantId = customData.tenant_id;
    if (tenantId) {
      await sql`INSERT INTO audit_logs (tenant_id, action, resource_type, resource_id, metadata) VALUES (${tenantId}, 'payment_failed', 'transaction', ${data.id as string || null}, ${JSON.stringify(data)})`;
    }
  }

  return c.json({ received: true, ignored: !["subscription.activated","subscription.created","transaction.completed","subscription.canceled","subscription.paused","transaction.payment_failed"].includes(eventType) });
});

// GET /api/billing/portal
router.get("/portal", authMiddleware, async (c) => {
  const env = c.env as { DATABASE_URL: string; PADDLE_API_KEY?: string; PADDLE_PRICE_GROWTH?: string; PADDLE_WEBHOOK_SECRET?: string; PADDLE_ENV?: string; PADDLE_PRICE_STARTER?: string };
  const paddleKey = env.PADDLE_API_KEY;
  if (!paddleKey) {
    return c.json({ error: "billing_not_configured", code: 503 }, 503);
  }
  const tenantId = c.get("tenantId");
  const sql = neon(env.DATABASE_URL);
  const [tenant] = await sql`SELECT paddle_customer_id FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  if (!tenant?.paddle_customer_id) {
    return c.json({ error: "no_subscription", code: 400 }, 400);
  }
  const base = apiBase(env);
  const res = await fetch(`${base}/customers/${tenant.paddle_customer_id}/portal-sessions`, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${paddleKey}`,
      "Content-Type": "application/json",
      "Paddle-Version": "1",
    },
    body: JSON.stringify({}),
  });
  const data = await res.json();
  if (data?.data?.urls?.general?.overview) {
    return c.json({ url: data.data.urls.general.overview });
  }
  const detail = data?.error?.detail || data?.error?.message || data?.detail || data;
  return c.json({ error: "paddle_error", detail, code: 502 }, 502);
});

// GET /api/billing/status
router.get("/status", authMiddleware, async (c) => {
  const env = c.env as { DATABASE_URL: string; PADDLE_API_KEY?: string; PADDLE_PRICE_GROWTH?: string; PADDLE_WEBHOOK_SECRET?: string; PADDLE_ENV?: string; PADDLE_PRICE_STARTER?: string };
  const tenantId = c.get("tenantId");
  const sql = neon(env.DATABASE_URL);
  const [tenant] = await sql`SELECT plan, paddle_customer_id FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  return c.json({
    plan: tenant?.plan || "free",
    paddle_customer_id: tenant?.paddle_customer_id || null,
    configured: Boolean(env.PADDLE_API_KEY),
  });
});

export { router as billingRouter };
