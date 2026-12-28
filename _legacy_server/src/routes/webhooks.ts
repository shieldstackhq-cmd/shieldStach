import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { verifyAuth } from "../middleware/auth";
import crypto from "crypto";

const router = new Hono();

// POST /api/webhooks - Create webhook
router.post("/", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const body = await c.req.json() as { url?: string; events?: string[] };
  if (!body.url) {
    return c.json({ error: "url required" }, 400);
  }
  const secret = crypto.randomUUID();
  const [webhook] = await sql`
    INSERT INTO webhooks (tenant_id, url, secret, events)
    VALUES (${tenantId}, ${body.url}, ${secret}, ${body.events || []})
    RETURNING id, url, events, active, created_at
  `;
  return c.json({ ...webhook, secret });
});

// GET /api/webhooks - List webhooks
router.get("/", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const webhooks = await sql`
    SELECT id, url, events, active, created_at
    FROM webhooks
    WHERE tenant_id = ${tenantId}
    ORDER BY created_at DESC
  `;
  return c.json(webhooks);
});

// DELETE /api/webhooks/:id - Delete webhook
router.delete("/:id", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  await sql`DELETE FROM webhooks WHERE id = ${id} AND tenant_id = ${tenantId}`;
  return c.json({ success: true });
});

// Helper function to deliver webhooks (called from scans/trust events)
export async function deliverWebhooks(env: any, tenantId: string, eventType: string, payload: any) {
  const sql = neon(env.DATABASE_URL);
  const webhooks = await sql`
    SELECT id, url, secret, events
    FROM webhooks
    WHERE tenant_id = ${tenantId} AND active = true
  `;

  for (const webhook of webhooks) {
    if (webhook.events.length > 0 && !webhook.events.includes(eventType)) {
      continue;
    }

    // Sign payload with HMAC-SHA256
    const secret = webhook.secret;
    const body = JSON.stringify(payload);
    const signature = crypto.createHmac("sha256", secret).update(body).digest("hex");

    let attempts = 0;
    let status = "failed";
    let responseCode = 0;
    let error = "";

    for (let i = 0; i < 3; i++) {
      attempts++;
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        const res = await fetch(webhook.url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-ShieldX-Signature": signature,
            "X-ShieldX-Event": eventType,
          },
          body,
          signal: controller.signal,
        });

        clearTimeout(timeoutId);
        responseCode = res.status;
        if (res.ok) {
          status = "success";
          break;
        } else {
          error = `HTTP ${res.status}`;
        }
      } catch (e: any) {
        error = e.message || String(e);
      }

      // Exponential backoff
      if (attempts < 3) {
        await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, attempts)));
      }
    }

    // Log delivery
    await sql`
      INSERT INTO webhook_deliveries (webhook_id, event_type, status, response_code, error, completed_at)
      VALUES (${webhook.id}, ${eventType}, ${status}, ${responseCode}, ${error}, now())
    `;
  }
}

export { router as webhooksRouter };