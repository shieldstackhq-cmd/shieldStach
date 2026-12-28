import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { verifyAuth } from "../middleware/auth";

const router = new Hono();

// GET /tasks - tenant-scoped compliance tasks
router.get("/tasks", async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  if (!tenantId) {
    return c.json({ error: "Missing tenantId" }, 401);
  }
  const framework = c.req.query("framework");
  let rows;
  if (framework) {
    rows = await sql`SELECT id, tenant_id, framework, task, completed, created_at FROM compliance_tasks WHERE tenant_id = ${tenantId} AND framework = ${framework}`;
  } else {
    rows = await sql`SELECT id, tenant_id, framework, task, completed, created_at FROM compliance_tasks WHERE tenant_id = ${tenantId}`;
  }
  return c.json(rows);
});

// GET /api/compliance/coverage?framework=soc2
router.get("/coverage", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const framework = c.req.query("framework") || "soc2";

  let totalControls = 0;
  try {
    const [total] = await sql`SELECT count(*) AS c FROM control_finding_map WHERE framework = ${framework}`;
    totalControls = Number(total?.c ?? 0);
  } catch {
    totalControls = 0;
  }

  let controlsWithEvidence = 0;
  try {
    const [withEvidence] = await sql`SELECT count(*) AS c FROM compliance_tasks WHERE tenant_id = ${tenantId} AND framework = ${framework} AND evidence_id IS NOT NULL`;
    controlsWithEvidence = Number(withEvidence?.c ?? 0);
  } catch {
    controlsWithEvidence = 0;
  }

  const coveragePct = totalControls > 0 ? Math.round((controlsWithEvidence / totalControls) * 100) : 0;

  return c.json({ total_controls: totalControls, controls_with_evidence: controlsWithEvidence, coverage_pct: coveragePct });
});

// POST /api/compliance/tasks/:id/evidence {type, resource_id}
router.post("/tasks/:id/evidence", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  const body = await c.req.json() as { type: string; resource_id: string };
  const [task] = await sql`
    UPDATE compliance_tasks SET evidence_type = ${body.type}, evidence_id = ${body.resource_id}, auto_collected = false
    WHERE id = ${id} AND tenant_id = ${tenantId}
    RETURNING *
  `;
  if (!task) {
    return c.json({ error: "Task not found" }, 404);
  }
  return c.json(task);
});

export { router as complianceRouter };
