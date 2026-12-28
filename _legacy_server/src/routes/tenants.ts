import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { z } from "zod";

const router = new Hono();

const settingsSchema = z.object({
  public_trust: z.boolean().optional(),
  trust_center_config: z.object({
    logo_url: z.string().optional(),
    primary_color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    show_scan_status: z.boolean().optional(),
    show_compliance: z.boolean().optional(),
    custom_domain: z.string().optional(),
  }).optional(),
}).strict();

// Get all tenants
router.get("/", async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const all = await sql`SELECT * FROM tenants`;
  return c.json(all);
});

// Create tenant
router.post("/", async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const body = await c.req.json() as any;
  const { name, plan } = body;
  const [tenant] = await sql`INSERT INTO tenants (name, plan) VALUES (${name}, ${plan || 'free'}) RETURNING *`;
  return c.json(tenant);
});

// Get single tenant
router.get("/:id", async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const id = c.req.param("id");
  const [tenant] = await sql`SELECT * FROM tenants WHERE id = ${id} LIMIT 1`;
  if (!tenant) {
    return c.json({ error: "Tenant not found" }, 404);
  }
  return c.json(tenant);
});

// Update tenant
router.patch("/:id", async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const id = c.req.param("id");
  const body = await c.req.json() as any;
  const [tenant] = await sql`UPDATE tenants SET name = ${body.name}, plan = ${body.plan} WHERE id = ${id} RETURNING *`;
  return c.json(tenant);
});

// Delete tenant
router.delete("/:id", async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const id = c.req.param("id");
  await sql`DELETE FROM tenants WHERE id = ${id}`;
  return c.json({ success: true });
});

// DELETE /api/tenants/me — delete tenant and all scoped rows
router.delete("/me", async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const body = await c.req.json() as any;
  const tenantId = body.tenantId;
  if (!tenantId) {
    return c.json({ error: "Missing tenantId", code: 400 }, 400);
  }
  await sql`DELETE FROM trust_events WHERE tenant_id = ${tenantId}`;
  await sql`DELETE FROM audit_logs WHERE tenant_id = ${tenantId}`;
  await sql`DELETE FROM users WHERE tenant_id = ${tenantId}`;
  await sql`DELETE FROM security_scans WHERE tenant_id = ${tenantId}`;
  await sql`DELETE FROM questionnaire_answers WHERE tenant_id = ${tenantId}`;
  await sql`DELETE FROM compliance_tasks WHERE tenant_id = ${tenantId}`;
  await sql`DELETE FROM tenants WHERE id = ${tenantId}`;
  return c.json({ success: true, deletedTenantId: tenantId });
});

// GET /api/tenants/me — get current tenant info
router.get("/me", async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const body = await c.req.json() as any;
  const tenantId = body.tenantId;
  if (!tenantId) {
    return c.json({ error: "Missing tenantId", code: 400 }, 400);
  }
  const [tenant] = await sql`SELECT name, slug, plan, public_trust, trust_center_config FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  if (!tenant) {
    return c.json({ error: "Tenant not found", code: 404 }, 404);
  }
  return c.json(tenant);
});

// PATCH /api/tenants/me — update tenant settings (public_trust and trust_center_config)
router.patch("/me", async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const body = await c.req.json() as any;
  const tenantId = body.tenantId;
  if (!tenantId) {
    return c.json({ error: "Missing tenantId", code: 400 }, 400);
  }
  let updates: string[] = [];
  if (body.public_trust !== undefined) {
    updates.push(`public_trust = ${body.public_trust}`);
  }
  if (body.trust_center_config !== undefined) {
    if (body.trust_center_config.custom_domain) {
      return c.json({ error: "custom_domain_not_implemented" }, 501);
    }
    updates.push(`trust_center_config = '${JSON.stringify(body.trust_center_config)}'::jsonb`);
  }
  if (updates.length === 0) {
    return c.json({ error: "No fields to update", code: 400 }, 400);
  }
  const sqlStr = `UPDATE tenants SET ${updates.join(", ")} WHERE id = '${tenantId}' RETURNING id, name, slug, public_trust, trust_center_config`;
  const rows = await sql`${sqlStr}`;
  const tenant = rows[0];
  return c.json({
    tenantId: tenant?.id || tenantId,
    name: tenant?.name || null,
    slug: tenant?.slug || null,
    public_trust: tenant?.public_trust === true,
  });
});

// POST /api/tenants/me/region {region}
router.post("/me/region", async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const body = await c.req.json() as { region: string; tenantId: string };
  if (body.region === "eu-west-1") {
    return c.json({ error: "eu_residency_unavailable", message: "EU residency is not available on the current plan; contact founder." }, 400);
  }
  await sql`UPDATE tenants SET region = ${body.region} WHERE id = ${body.tenantId}`;
  return c.json({ success: true, region: body.region });
});

export { router as tenantsRouter };