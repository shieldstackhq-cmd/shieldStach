import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { verifyAuth } from "../middleware/auth";

const router = new Hono();

// POST /api/alerts - Create alert channel
router.post("/", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const body = await c.req.json() as { type: string; config: any; min_severity?: string };
  
  // Enforce starter+ plan
  const [tenant] = await sql`SELECT plan FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  if (tenant?.plan === 'free') {
    return c.json({ error: "alert_requires_paid_plan" }, 403);
  }
  
  const [channel] = await sql`
    INSERT INTO alert_channels (tenant_id, type, config, min_severity)
    VALUES (${tenantId}, ${body.type}, ${JSON.stringify(body.config)}, ${body.min_severity || 'medium'})
    RETURNING *
  `;
  return c.json(channel);
});

// GET /api/alerts - List alert channels
router.get("/", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const channels = await sql`
    SELECT * FROM alert_channels WHERE tenant_id = ${tenantId} ORDER BY created_at DESC
  `;
  return c.json(channels);
});

// PATCH /api/alerts/:id - Update alert channel
router.patch("/:id", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  const body = await c.req.json() as { enabled?: boolean; min_severity?: string };
  const [channel] = await sql`
    UPDATE alert_channels SET enabled = ${body.enabled}, min_severity = ${body.min_severity}
    WHERE id = ${id} AND tenant_id = ${tenantId}
    RETURNING *
  `;
  if (!channel) {
    return c.json({ error: "Alert channel not found" }, 404);
  }
  return c.json(channel);
});

// DELETE /api/alerts/:id - Delete alert channel
router.delete("/:id", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  await sql`DELETE FROM alert_channels WHERE id = ${id} AND tenant_id = ${tenantId}`;
  return c.json({ success: true });
});

export { router as alertsRouter };