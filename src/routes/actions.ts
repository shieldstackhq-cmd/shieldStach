// AI action queue routes: list, approve, dismiss, and complete actions.
import { Hono } from "hono";
import { authMiddleware } from "../middleware/auth";
import { z } from "zod";
import { sql } from "../lib/db";
import { generateActions } from "../lib/actions/rank";

const router = new Hono();

// GET /api/actions
router.get("/", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const userId = (c as any).get("userId");

  // Delete old open actions for regeneration
  await sql`DELETE FROM security_actions WHERE tenant_id = ${tenantId} AND status = 'open'`;

  const ranked = await generateActions(tenantId);

  // Insert new actions
  for (const a of ranked) {
    await sql`
      INSERT INTO security_actions (tenant_id, action_type, title, description, reason, impact_score, source_type, source_id, status)
      VALUES (${tenantId}, ${a.action_type}, ${a.title}, ${a.description}, ${a.reason}, ${a.impact_score}, ${a.source_type}, ${a.source_id}, 'open')
    `;
  }

  // Fetch open actions
  const rows = await sql`
    SELECT id, action_type, title, description, reason, impact_score, source_type, source_id, status
    FROM security_actions WHERE tenant_id = ${tenantId} AND status = 'open'
    ORDER BY impact_score DESC, created_at ASC
    LIMIT 20
  `;

  return c.json({
    actions: rows,
    generated_at: new Date().toISOString(),
    disclaimer: "Actions are ranked by a fixed formula from stored evidence. ShieldX does not predict future risk or use an ML model. Review each action before approving.",
  });
});

// POST /api/actions/:id/approve
router.post("/:id/approve", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const userId = (c as any).get("userId");
  const id = c.req.param("id");

  const [row] = await sql`
    UPDATE security_actions SET status = 'approved', approved_by = ${userId}, approved_at = now(), updated_at = now()
    WHERE id = ${id} AND tenant_id = ${tenantId}
    RETURNING id, action_type, title, description, reason, impact_score, source_type, source_id, status, approved_at
  `;
  if (!row) return c.json({ error: "Not found", code: 404 }, 404);
  return c.json(row);
});

// POST /api/actions/:id/dismiss
router.post("/:id/dismiss", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  let body: unknown;
  try { body = await c.req.json(); } catch { return c.json({ error: "Invalid JSON", code: 400 }, 400); }
  const parsed = z.object({ reason: z.string().min(1) }).strict().safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);

  const [row] = await sql`
    UPDATE security_actions SET status = 'dismissed', updated_at = now()
    WHERE id = ${id} AND tenant_id = ${tenantId}
    RETURNING id, action_type, title, description, reason, impact_score, source_type, source_id, status
  `;
  if (!row) return c.json({ error: "Not found", code: 404 }, 404);
  return c.json(row);
});

// POST /api/actions/:id/complete
router.post("/:id/complete", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");

  const [row] = await sql`
    UPDATE security_actions SET status = 'completed', completed_at = now(), updated_at = now()
    WHERE id = ${id} AND tenant_id = ${tenantId}
    RETURNING id, action_type, title, description, reason, impact_score, source_type, source_id, status, completed_at
  `;
  if (!row) return c.json({ error: "Not found", code: 404 }, 404);
  return c.json(row);
});

export { router as actionsRouter };
