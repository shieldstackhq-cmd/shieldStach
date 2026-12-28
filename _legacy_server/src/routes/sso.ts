import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { verifyAuth } from "../middleware/auth";

const router = new Hono();

router.get("/", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const [config] = await sql`SELECT * FROM sso_configs WHERE tenant_id = ${tenantId} LIMIT 1`;
  return c.json(config || { enabled: false });
});

router.post("/", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const [tenant] = await sql`SELECT plan FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  if (tenant?.plan !== "enterprise") {
    return c.json({ error: "plan_forbidden" }, 403);
  }
  const body = await c.req.json() as { provider: string; metadata_url: string; enabled?: boolean };
  const [config] = await sql`
    INSERT INTO sso_configs (tenant_id, provider, metadata_url, enabled)
    VALUES (${tenantId}, ${body.provider}, ${body.metadata_url}, ${body.enabled ?? true})
    ON CONFLICT (tenant_id) DO UPDATE SET provider = ${body.provider}, metadata_url = ${body.metadata_url}, enabled = ${body.enabled ?? true}
    RETURNING *
  `;
  return c.json(config);
});

router.delete("/", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  await sql`DELETE FROM sso_configs WHERE tenant_id = ${tenantId}`;
  return c.json({ success: true });
});

export { router as ssoRouter };