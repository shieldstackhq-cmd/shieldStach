// Tenant SSO configuration get, set, and delete routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware } from "../middleware/auth";

const router = new Hono();

// GET /api/sso
router.get("/", authMiddleware, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const [config] = await sql`SELECT * FROM sso_configs WHERE tenant_id = ${tenantId} LIMIT 1`;
  if (!config) return c.json({ enabled: false });
  const cfg = config.config || {};
  return c.json({ ...cfg, provider: config.provider, enabled: cfg.enabled ?? false });
});

// POST /api/sso
router.post("/", authMiddleware, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const [tenant] = await sql`SELECT plan FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  const plan = tenant?.plan || "free";
  if (plan === "free") {
    return c.json({ error: "plan_forbidden", code: 403 }, 403);
  }
  const body = await c.req.json() as { provider: string; metadata_url: string; enabled?: boolean };
  const configObj = { metadata_url: body.metadata_url, enabled: body.enabled ?? true };

  const [existing] = await sql`SELECT id FROM sso_configs WHERE tenant_id = ${tenantId} LIMIT 1`;
  let config;
  if (existing) {
    [config] = await sql`
      UPDATE sso_configs SET provider = ${body.provider}, config = ${JSON.stringify(configObj)}::jsonb
      WHERE tenant_id = ${tenantId}
      RETURNING *
    `;
  } else {
    [config] = await sql`
      INSERT INTO sso_configs (tenant_id, provider, config)
      VALUES (${tenantId}, ${body.provider}, ${JSON.stringify(configObj)}::jsonb)
      RETURNING *
    `;
  }
  const cfg = config.config || {};
  return c.json({ ...cfg, provider: config.provider, enabled: cfg.enabled ?? false });
});

// DELETE /api/sso
router.delete("/", authMiddleware, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  await sql`DELETE FROM sso_configs WHERE tenant_id = ${tenantId}`;
  return c.json({ success: true });
});

export { router as ssoRouter };
