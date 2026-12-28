import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { verifyAuth } from "../middleware/auth";

const router = new Hono();

function apiBase(env: any): string {
  const e = env.PADDLE_ENV === "live" ? "live" : "sandbox";
  return e === "live" ? "https://api.paddle.com" : "https://sandbox-api.paddle.com";
}

router.post("/checkout-session", verifyAuth, async (c) => {
  const env = c.env as any;
  const paddleKey = env.PADDLE_API_KEY;
  if (!paddleKey) {
    return c.json({ error: "billing_not_configured" }, 503);
  }
  const tenantId = (c as any).get("tenantId");
  const body = await c.req.json() as { plan: string };
  const plan = body.plan;

  if (plan === "enterprise") {
    return c.json({ error: "enterprise_contact_founder" }, 400);
  }
  if (plan !== "starter" && plan !== "growth") {
    return c.json({ error: "invalid_plan" }, 400);
  }

  const priceId = plan === "starter" ? env.PADDLE_PRICE_STARTER : env.PADDLE_PRICE_GROWTH;
  if (!priceId) {
    return c.json({ error: "paddle_price_not_configured" }, 503);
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
      checkout: { url: "https://shieldex.dev/dashboard?billing=success" },
    }),
  });
  const data = await res.json() as any;
  if (data?.data?.checkout?.url) {
    return c.json({ url: data.data.checkout.url });
  }
  const detail = data?.error?.detail || data?.error?.message || data?.detail || data;
  return c.json({ error: "paddle_error", detail }, 502);
});

router.post("/webhook", async (c) => {
  const env = c.env as any;
  const webhookSecret = env.PADDLE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return c.json({ error: "webhook_secret_not_configured" }, 503);
  }
  const rawBody = await c.req.text();
  const sigHeader = c.req.header("Paddle-Signature") || "";

  const parts: Record<string, string> = {};
  for (const seg of sigHeader.split(";")) {
    const [k, v] = seg.split("=");
    if (k && v) parts[k] = v;
  }
  const ts = parts.ts;
  const h1 = parts.h1;
  if (!ts || !h1) {
    return c.json({ error: "invalid_signature" }, 401);
  }

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw", encoder.encode(webhookSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(`${ts}:${rawBody}`));
  const macHex = Array.from(new Uint8Array(mac)).map(b => b.toString(16).padStart(2, "0")).join("");

  let mismatch = macHex.length !== h1.length;
  for (let i = 0; i < Math.max(macHex.length, h1.length); i++) {
    if (macHex.charCodeAt(i) !== h1.charCodeAt(i)) mismatch = true;
  }
  if (mismatch) {
    return c.json({ error: "invalid_signature" }, 401);
  }

  let event: any;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return c.json({ error: "invalid_payload" }, 400);
  }

  const sql = neon(env.DATABASE_URL);
  const eventType = event.event_type || event.type;
  const data = event.data || {};

  if (eventType === "subscription.activated" || eventType === "subscription.created" || eventType === "transaction.completed") {
    const tenantId = data.custom_data?.tenant_id;
    const plan = data.custom_data?.plan;
    const customerId = data.customer_id;
    if (tenantId && plan) {
      await sql`UPDATE tenants SET plan = ${plan}, paddle_customer_id = ${customerId || null} WHERE id = ${tenantId}`;
    }
  } else if (eventType === "subscription.canceled" || eventType === "subscription.paused") {
    const customerId = data.customer_id;
    if (customerId) {
      await sql`UPDATE tenants SET plan = 'free' WHERE paddle_customer_id = ${customerId}`;
    }
  } else if (eventType === "transaction.payment_failed") {
    const tenantId = data.custom_data?.tenant_id;
    if (tenantId) {
      await sql`INSERT INTO audit_logs (tenant_id, action, resource_type, resource_id, metadata) VALUES (${tenantId}, 'payment_failed', 'transaction', ${data.id || null}, ${JSON.stringify(data)})`;
    }
  }

  const knownTypes = ["subscription.activated","subscription.created","transaction.completed","subscription.canceled","subscription.paused","transaction.payment_failed"];
  return c.json({ received: true, ignored: !knownTypes.includes(eventType) });
});

router.get("/portal", verifyAuth, async (c) => {
  const env = c.env as any;
  const paddleKey = env.PADDLE_API_KEY;
  if (!paddleKey) {
    return c.json({ error: "billing_not_configured" }, 503);
  }
  const tenantId = (c as any).get("tenantId");
  const sql = neon(env.DATABASE_URL);
  const [tenant] = await sql`SELECT paddle_customer_id FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  if (!tenant?.paddle_customer_id) {
    return c.json({ error: "no_subscription" }, 400);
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
  const data = await res.json() as any;
  if (data?.data?.urls?.general?.overview) {
    return c.json({ url: data.data.urls.general.overview });
  }
  const detail = data?.error?.detail || data?.error?.message || data?.detail || data;
  return c.json({ error: "paddle_error", detail }, 502);
});

router.get("/status", verifyAuth, async (c) => {
  const env = c.env as any;
  const tenantId = (c as any).get("tenantId");
  const sql = neon(env.DATABASE_URL);
  const [tenant] = await sql`SELECT plan, paddle_customer_id FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  return c.json({
    plan: tenant?.plan || "free",
    paddle_customer_id: tenant?.paddle_customer_id || null,
    configured: Boolean(env.PADDLE_API_KEY),
  });
});

export { router as billingRouter };