// Tenant encryption key create and list routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware } from "../middleware/auth";

const router = new Hono();

// GET /api/tenant-keys
router.get("/", authMiddleware, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const keys = await sql`SELECT * FROM tenant_keys WHERE tenant_id = ${tenantId}`;
  return c.json(keys);
});

// POST /api/tenant-keys
router.post("/", authMiddleware, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const [tenant] = await sql`SELECT plan FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  if (tenant?.plan !== "enterprise") {
    return c.json({ error: "plan_forbidden", code: 403 }, 403);
  }
  const kid = crypto.randomUUID();
  const [key] = await sql`INSERT INTO tenant_keys (tenant_id, kid, key_id, key_material, status) VALUES (${tenantId}, ${kid}, ${kid}, '', 'active') RETURNING *`;
  return c.json(key);
});

export { router as tenantKeysRouter };;
