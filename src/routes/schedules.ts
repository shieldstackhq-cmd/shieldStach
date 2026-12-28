// Scheduled scan create, list, update, delete, run, and run-history routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware } from "../middleware/auth";
import { runScanner } from "../lib/scanner";
import { emitTrustEvent } from "../lib/trust";
import { deliverAlert } from "../lib/alerts";
import { recordScanDiff } from "../lib/scan-diff";

const router = new Hono();

// GET /api/schedules - List schedules for tenant
router.get("/", authMiddleware, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const schedules = await sql`
    SELECT * FROM schedules WHERE tenant_id = ${tenantId} ORDER BY created_at DESC
  `;
  const enriched = [];
  for (const s of schedules) {
    const [run] = await sql`
      SELECT scan_id FROM schedule_runs
      WHERE schedule_id = ${s.id} AND tenant_id = ${tenantId} AND scan_id IS NOT NULL
      ORDER BY run_at DESC LIMIT 1
    `;
    let last_diff = null;
    if (run?.scan_id) {
      const [d] = await sql`
        SELECT new_findings, fixed_findings, still_open_findings, created_at
        FROM scan_diffs
        WHERE scan_id = ${run.scan_id} AND tenant_id = ${tenantId}
        ORDER BY created_at DESC LIMIT 1
      `;
      if (d) {
        last_diff = {
          new_count: Number(d.new_findings || 0),
          fixed_count: Number(d.fixed_findings || 0),
          still_open_count: Number(d.still_open_findings || 0),
          created_at: d.created_at,
        };
      }
    }
    enriched.push({ ...s, last_scan_id: run?.scan_id || null, last_diff });
  }
  return c.json(enriched);
});

// POST /api/schedules - Create schedule
router.post("/", authMiddleware, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const body = await c.req.json() as { target_url: string; cron_expr: string; enabled?: boolean };
  const [schedule] = await sql`
    INSERT INTO schedules (tenant_id, target_url, cron_expr, enabled, last_run_at, next_run_at)
    VALUES (${tenantId}, ${body.target_url}, ${body.cron_expr}, ${body.enabled ?? true}, NULL, NOW() + INTERVAL '1 hour')
    RETURNING *
  `;
  return c.json(schedule);
});

// PATCH /api/schedules/:id - Update schedule
router.patch("/:id", authMiddleware, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  const body = await c.req.json() as { enabled?: boolean };
  const [schedule] = await sql`
    UPDATE schedules SET enabled = ${body.enabled}, last_run_at = now()
    WHERE id = ${id} AND tenant_id = ${tenantId}
    RETURNING *
  `;
  if (!schedule) {
    return c.json({ error: "Schedule not found", code: 404 }, 404);
  }
  return c.json(schedule);
});

// DELETE /api/schedules/:id - Delete schedule
router.delete("/:id", authMiddleware, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  await sql`DELETE FROM schedules WHERE id = ${id} AND tenant_id = ${tenantId}`;
  return c.json({ success: true });
});

// GET /api/schedules/:id/runs - last 10 runs
router.get("/:id/runs", authMiddleware, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  const runs = await sql`
    SELECT * FROM schedule_runs WHERE schedule_id = ${id} AND tenant_id = ${tenantId} ORDER BY run_at DESC LIMIT 10
  `;
  return c.json(runs.map((r: any) => ({ run_at: r.run_at, scan_id: r.scan_id, status: r.status })));
});

// Manual trigger (admin only): POST /api/schedules/:id/run
// - Requires admin role
// - Schedule must belong to caller's tenant
// - Runs scanner for that specific schedule only
router.post("/:id/run", authMiddleware, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const userId = (c as any).get("userId");
  const role = (c as any).get("role");
  const scheduleId = c.req.param("id");

  // Admin-only: members cannot trigger manual runs
  if (role !== "admin" && role !== "owner") {
    return c.json({ error: "forbidden", code: 403 }, 403);
  }

  // Verify schedule exists and belongs to this tenant
  const [schedule] = await sql`SELECT * FROM schedules WHERE id = ${scheduleId} AND tenant_id = ${tenantId} LIMIT 1`;
  if (!schedule) {
    return c.json({ error: "Schedule not found", code: 404 }, 404);
  }

  try {
    const result = await runScanner(schedule.target_url);
    const { findings, status } = result;
    const [scan] = await sql`
      INSERT INTO security_scans (tenant_id, target_url, status, findings)
      VALUES (${tenantId}, ${schedule.target_url}, ${status}, ${JSON.stringify(findings)})
      RETURNING *
    `;
    const diffResult = await recordScanDiff(sql, tenantId, schedule.target_url, scan.id, findings);
    await emitTrustEvent(sql, tenantId, "scan_created", scan.id, {
      status,
      finding_count: findings.length,
      scheduled: false,
      diff_new_count: diffResult.new_count,
      diff_fixed_count: diffResult.fixed_count,
      diff_still_open_count: diffResult.still_open_count,
    });
    for (const f of diffResult.alert_findings) {
      try { await deliverAlert((c.env as any), tenantId, f); } catch (e) { console.error("Alert delivery failed:", e); }
    }
    await sql`
      UPDATE schedules SET last_run_at = now(), next_run_at = now() + INTERVAL '1 hour' WHERE id = ${scheduleId}
    `;
    await sql`
      INSERT INTO schedule_runs (schedule_id, tenant_id, scan_id, status, run_at)
      VALUES (${scheduleId}, ${tenantId}, ${scan.id}, ${status}, now())
    `;
    return c.json({
      scan_id: scan.id,
      next_run_at: schedule.next_run_at,
      diff: {
        has_previous: diffResult.has_previous,
        new_count: diffResult.new_count,
        fixed_count: diffResult.fixed_count,
        still_open_count: diffResult.still_open_count,
      },
    });
  } catch (e) {
    await sql`
      INSERT INTO schedule_runs (schedule_id, tenant_id, scan_id, status, run_at)
      VALUES (${scheduleId}, ${tenantId}, NULL, 'failed', now())
    `.catch(() => {});
    return c.json({ error: String(e), code: 500 }, 500);
  }
});

// Keep GET /:id/runs for listing runs (read-only)
export { router as schedulesRouter };
