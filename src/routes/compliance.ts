// Compliance task, coverage, and readiness report routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware } from "../middleware/auth";
import { z } from "zod";
import { sql } from "../lib/db";
import { emitTrustEvent } from "../lib/trust";

const router = new Hono();

// Schema for compliance task creation
const taskSchema = z.object({
  framework: z.enum(["soc2", "gdpr", "hipaa"]),
  task_name: z.string().min(1),
  evidence_url: z.string().url().optional(),
}).strict();

// Schema for compliance task update
const taskUpdateSchema = z.object({
  status: z.string().min(1),
  evidence_url: z.string().url().optional(),
}).strict();

// POST /api/compliance/tasks
router.post("/tasks", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const body = await c.req.json() as any;

  const parsed = taskSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400 }, 400);
  }

  const { framework, task_name, evidence_url } = parsed.data;

  await sql`
    INSERT INTO compliance_tasks (tenant_id, framework, task_name, status, evidence_url)
    VALUES (${tenantId}, ${framework}, ${task_name}, 'pending', ${evidence_url || null})
  `;

  return c.json({ success: true });
});

// GET /api/compliance/tasks
router.get("/tasks", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const framework = c.req.query("framework");

  const rows = framework
    ? await sql`
        SELECT id, framework, task_name, status, evidence_url, updated_at FROM compliance_tasks WHERE tenant_id = ${tenantId} AND framework = ${framework}
      `
    : await sql`
        SELECT id, framework, task_name, status, evidence_url, updated_at FROM compliance_tasks WHERE tenant_id = ${tenantId}
      `;

  return c.json(rows);
});

// PATCH /api/compliance/tasks/:id
router.patch("/tasks/:id", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const taskId = c.req.param("id") as string;
  const body = await c.req.json() as any;

  const parsed = taskUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400 }, 400);
  }

  const { status, evidence_url } = parsed.data;

  await sql`
    UPDATE compliance_tasks
    SET status = ${status}, evidence_url = ${evidence_url}, updated_at = now()
    WHERE id = ${taskId} AND tenant_id = ${tenantId}
  `;
  if (status === "done") {
    await emitTrustEvent(sql, tenantId as string, "task_completed", taskId, { status });
  }

  return c.json({ success: true });
});

// GET /api/compliance/coverage?framework=soc2
router.get("/coverage", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const framework = c.req.query("framework") || "soc2";

  let totalControls = 0;
  try {
    const [total] = await sql`SELECT count(*) AS c FROM control_finding_map WHERE framework = ${framework}`;
    totalControls = Number(total?.c ?? 0);
  } catch { // fail-open: ignore non-critical failure
    totalControls = 0;
  }

  let controlsWithEvidence = 0;
  try {
    const [withEvidence] = await sql`SELECT count(*) AS c FROM compliance_tasks WHERE tenant_id = ${tenantId} AND framework = ${framework} AND evidence_id IS NOT NULL`;
    controlsWithEvidence = Number(withEvidence?.c ?? 0);
  } catch { // fail-open: ignore non-critical failure
    controlsWithEvidence = 0;
  }

  const coveragePct = totalControls > 0 ? Math.round((controlsWithEvidence / totalControls) * 100) : 0;

  return c.json({ total_controls: totalControls, controls_with_evidence: controlsWithEvidence, coverage_pct: coveragePct });
});

// GET /api/compliance/report?framework=soc2
router.get("/report", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const framework = c.req.query("framework") || "soc2";
  const sql = neon((c.env as any).DATABASE_URL);

  // Get tenant info
  const [tenant] = await sql`SELECT id, name FROM tenants WHERE id = ${tenantId} LIMIT 1`;

  // Get all compliance tasks for this framework
  const tasks = await sql`
    SELECT id, task_name, status, evidence_url, framework
    FROM compliance_tasks
    WHERE tenant_id = ${tenantId} AND framework = ${framework}
    ORDER BY task_name ASC
  `;

  const controls = tasks.map((t: any) => ({
    control_id: t.id,
    task_name: t.task_name,
    status: t.status,
    evidence_type: t.evidence_url ? "url" : null,
    evidence_id: t.evidence_url || null,
    evidence_count: t.evidence_url ? 1 : 0,
  }));

  const totalControls = controls.length;
  const doneControls = controls.filter((c: any) => c.status === "done").length;
  const coveragePct = totalControls > 0 ? Math.round((doneControls / totalControls) * 100) : 0;

  return c.json({
    framework,
    tenant: { id: tenant?.id, name: tenant?.name },
    generated_at: new Date().toISOString(),
    controls,
    coverage_pct: coveragePct,
    disclaimer: "This report is a readiness checklist. It is not an audit or certification.",
  });
});

export { router as complianceRouter };
