import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { verifyAuth } from "../middleware/auth";

const router = new Hono();

router.get("/", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const keys = await sql`SELECT * FROM tenant_keys WHERE tenant_id = ${tenantId}`;
  return c.json(keys);
});

router.post("/", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const [tenant] = await sql`SELECT plan FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  if (tenant?.plan !== "enterprise") {
    return c.json({ error: "plan_forbidden" }, 403);
  }
  const kid = crypto.randomUUID();
  const [key] = await sql`INSERT INTO tenant_keys (tenant_id, kid, status) VALUES (${tenantId}, ${kid}, 'active') RETURNING *`;
  return c.json(key);
});

export { router as tenantKeysRouter };