// AI system and agent inventory routes, including agent creation and risk summary.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware } from "../middleware/auth";
import { z } from "zod";

const router = new Hono();

// Ensure AI agent inventory v2 columns exist (auto-migrate)
async function ensureAgentColumns(sql: any) {
  try {
    await sql`ALTER TABLE ai_systems ADD COLUMN IF NOT EXISTS agent_type text DEFAULT 'model'`;
    await sql`ALTER TABLE ai_systems ADD COLUMN IF NOT EXISTS permissions jsonb DEFAULT '[]'::jsonb`;
    await sql`ALTER TABLE ai_systems ADD COLUMN IF NOT EXISTS data_access text[] DEFAULT '{}'::text[]`;
    await sql`ALTER TABLE ai_systems ADD COLUMN IF NOT EXISTS last_seen_at timestamptz`;
  } catch (e) {
    // Columns may already exist or table may not exist yet
    console.error("ensureAgentColumns error:", e);
  }
}

const agentPermissionSchema = z.object({
  resource: z.string().min(1),
  action: z.string().min(1),
}).strict();

const createSchema = z.object({
  name: z.string().min(1),
  provider: z.string().min(1),
  model: z.string().optional(),
  use_case: z.string().optional(),
  data_classes: z.array(z.string()).optional(),
  agent_permissions: z.array(agentPermissionSchema).optional(),
  has_human_review: z.boolean().optional(),
  has_output_logging: z.boolean().optional(),
  agent_type: z.string().optional(),
  permissions: z.array(agentPermissionSchema).optional(),
  data_access: z.array(z.string()).optional(),
  last_seen_at: z.string().optional(),
}).strict();

const agentCreateSchema = z.object({
  name: z.string().min(1),
  provider: z.string().min(1),
  model: z.string().optional(),
  agent_type: z.enum(['copilot', 'custom', 'vendor_feature']).default('copilot'),
  permissions: z.array(agentPermissionSchema).optional(),
  data_access: z.array(z.string()).optional(),
  has_human_review: z.boolean().optional(),
}).strict();

const updateSchema = createSchema.partial();

// POST /api/ai-systems
router.post("/", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const sql = neon((c.env as any).DATABASE_URL);
  await ensureAgentColumns(sql);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "Invalid JSON", code: 400 }, 400);
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  const d = parsed.data;
  try {
    const [row] = await sql`
      INSERT INTO ai_systems (tenant_id, name, provider, model, use_case, data_classes, agent_permissions, has_human_review, has_output_logging, agent_type, permissions, data_access, last_seen_at)
      VALUES (
        ${tenantId},
        ${d.name},
        ${d.provider},
        ${d.model || null},
        ${d.use_case || null},
        ${d.data_classes || []},
        ${JSON.stringify(d.agent_permissions || [])}::jsonb,
        ${d.has_human_review ?? false},
        ${d.has_output_logging ?? false},
        ${d.agent_type || 'model'},
        ${JSON.stringify(d.permissions || [])}::jsonb,
        ${d.data_access || []},
        ${d.last_seen_at || null}
      )
      RETURNING *
    `;
    return c.json(row, 201);
  } catch (e: any) {
    return c.json({ error: String(e?.message || e), code: 500 }, 500);
  }
});

// POST /api/ai-systems/agent - create an AI agent
router.post("/agent", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const sql = neon((c.env as any).DATABASE_URL);
  await ensureAgentColumns(sql);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "Invalid JSON", code: 400 }, 400);
  }

  const parsed = agentCreateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  const d = parsed.data;
  try {
    const [row] = await sql`
      INSERT INTO ai_systems (tenant_id, name, provider, model, agent_type, permissions, data_access, has_human_review, last_seen_at)
      VALUES (
        ${tenantId},
        ${d.name},
        ${d.provider},
        ${d.model || null},
        ${d.agent_type},
        ${JSON.stringify(d.permissions || [])}::jsonb,
        ${d.data_access || []},
        ${d.has_human_review ?? false},
        now()
      )
      RETURNING *
    `;
    return c.json(row, 201);
  } catch (e: any) {
    return c.json({ error: String(e?.message || e), code: 500 }, 500);
  }
});

// GET /api/ai-systems/agents - returns all ai_systems where agent_type != 'model'
router.get("/agents", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const sql = neon((c.env as any).DATABASE_URL);
  await ensureAgentColumns(sql);
  const rows = await sql`SELECT * FROM ai_systems WHERE tenant_id = ${tenantId} AND agent_type IS NOT NULL AND agent_type != 'model' ORDER BY created_at DESC`;
  return c.json(rows);
});

// GET /api/ai-systems
router.get("/", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const sql = neon((c.env as any).DATABASE_URL);
  await ensureAgentColumns(sql);
  const rows = await sql`SELECT * FROM ai_systems WHERE tenant_id = ${tenantId} ORDER BY created_at DESC`;
  return c.json(rows);
});

// PATCH /api/ai-systems/:id
router.patch("/:id", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  const sql = neon((c.env as any).DATABASE_URL);
  await ensureAgentColumns(sql);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "Invalid JSON", code: 400 }, 400);
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  const d = parsed.data;
  if (d.name !== undefined) await sql`UPDATE ai_systems SET name = ${d.name}, updated_at = now() WHERE id = ${id} AND tenant_id = ${tenantId}`;
  if (d.provider !== undefined) await sql`UPDATE ai_systems SET provider = ${d.provider}, updated_at = now() WHERE id = ${id} AND tenant_id = ${tenantId}`;
  if (d.model !== undefined) await sql`UPDATE ai_systems SET model = ${d.model}, updated_at = now() WHERE id = ${id} AND tenant_id = ${tenantId}`;
  if (d.use_case !== undefined) await sql`UPDATE ai_systems SET use_case = ${d.use_case}, updated_at = now() WHERE id = ${id} AND tenant_id = ${tenantId}`;
  if (d.data_classes !== undefined) await sql`UPDATE ai_systems SET data_classes = ${d.data_classes}, updated_at = now() WHERE id = ${id} AND tenant_id = ${tenantId}`;
  if (d.agent_permissions !== undefined) await sql`UPDATE ai_systems SET agent_permissions = ${JSON.stringify(d.agent_permissions)}::jsonb, updated_at = now() WHERE id = ${id} AND tenant_id = ${tenantId}`;
  if (d.has_human_review !== undefined) await sql`UPDATE ai_systems SET has_human_review = ${d.has_human_review}, updated_at = now() WHERE id = ${id} AND tenant_id = ${tenantId}`;
  if (d.has_output_logging !== undefined) await sql`UPDATE ai_systems SET has_output_logging = ${d.has_output_logging}, updated_at = now() WHERE id = ${id} AND tenant_id = ${tenantId}`;
  if (d.agent_type !== undefined) await sql`UPDATE ai_systems SET agent_type = ${d.agent_type}, updated_at = now() WHERE id = ${id} AND tenant_id = ${tenantId}`;
  if (d.permissions !== undefined) await sql`UPDATE ai_systems SET permissions = ${JSON.stringify(d.permissions)}::jsonb, updated_at = now() WHERE id = ${id} AND tenant_id = ${tenantId}`;
  if (d.data_access !== undefined) await sql`UPDATE ai_systems SET data_access = ${d.data_access}, updated_at = now() WHERE id = ${id} AND tenant_id = ${tenantId}`;
  if (d.last_seen_at !== undefined) await sql`UPDATE ai_systems SET last_seen_at = ${d.last_seen_at}, updated_at = now() WHERE id = ${id} AND tenant_id = ${tenantId}`;

  const [row] = await sql`SELECT * FROM ai_systems WHERE id = ${id} AND tenant_id = ${tenantId} LIMIT 1`;
  if (!row) return c.json({ error: "Not found", code: 404 }, 404);
  return c.json(row);
});

// DELETE /api/ai-systems/:id
router.delete("/:id", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  const sql = neon((c.env as any).DATABASE_URL);
  await ensureAgentColumns(sql);
  await sql`DELETE FROM ai_systems WHERE id = ${id} AND tenant_id = ${tenantId}`;
  return c.json({ success: true });
});

// GET /api/ai-systems/risk-summary
router.get("/risk-summary", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const sql = neon((c.env as any).DATABASE_URL);
  await ensureAgentColumns(sql);
  const rows = await sql`SELECT * FROM ai_systems WHERE tenant_id = ${tenantId}`;

  const total_systems = rows.length;
  const systems_processing_pii = rows.filter((r: any) => Array.isArray(r.data_classes) && r.data_classes.includes("PII")).length;
  const systems_without_human_review = rows.filter((r: any) => r.has_human_review !== true).length;
  const systems_without_logging = rows.filter((r: any) => r.has_output_logging !== true).length;
  const systems_with_write_permissions = rows.filter((r: any) => {
    const perms = Array.isArray(r.agent_permissions) ? r.agent_permissions : [];
    return perms.some((p: any) => String(p?.action || "").toLowerCase() !== "read");
  }).length;

  // Agent-specific counts
  const agents = rows.filter((r: any) => r.agent_type && r.agent_type !== 'model');
  const agents_with_write_permissions = agents.filter((r: any) => {
    const perms = Array.isArray(r.permissions) ? r.permissions : [];
    return perms.some((p: any) => String(p?.action || "").toLowerCase() !== "read");
  }).length;
  const agents_with_customer_data = agents.filter((r: any) => {
    const da = Array.isArray(r.data_access) ? r.data_access : [];
    return da.includes('customer_data');
  }).length;
  const agents_without_human_review = agents.filter((r: any) => r.has_human_review !== true).length;
  const high_risk_agents = agents.filter((r: any) => {
    const perms = Array.isArray(r.permissions) ? r.permissions : [];
    const hasWrite = perms.some((p: any) => String(p?.action || "").toLowerCase() !== "read");
    const da = Array.isArray(r.data_access) ? r.data_access : [];
    const hasCustomerData = da.includes('customer_data');
    return hasWrite && hasCustomerData && r.has_human_review !== true;
  }).length;

  let risk_level: "low" | "medium" | "high" = "low";
  const hasNoReviewAndPii = rows.some((r: any) => r.has_human_review !== true && Array.isArray(r.data_classes) && r.data_classes.includes("PII"));
  if (hasNoReviewAndPii || high_risk_agents > 0) {
    risk_level = "high";
  } else if (systems_without_human_review > 0 || systems_without_logging > 0 || agents_without_human_review > 0) {
    risk_level = "medium";
  } else {
    risk_level = "low";
  }

  return c.json({
    total_systems,
    systems_processing_pii,
    systems_without_human_review,
    systems_without_logging,
    systems_with_write_permissions,
    risk_level,
    agents_total: agents.length,
    agents_with_write_permissions,
    agents_with_customer_data,
    agents_without_human_review,
    high_risk_agents,
  });
});

export { router as aiSystemsRouter };
