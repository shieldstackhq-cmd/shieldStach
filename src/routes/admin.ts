// Superadmin routes: tenants, users, audit log, health, trends, and support queue.
import { Hono } from "hono";
import type { Context } from "hono";
import { neon } from "@neondatabase/serverless";
import { requireSuperadmin } from "../middleware/auth";
import { internal } from "../lib/errors";
import type { RouteEnv } from "../lib/types";

const router = new Hono<RouteEnv>();

// GET /api/admin/overview
router.get("/overview", requireSuperadmin, async (c: Context<RouteEnv>) => {
  try {
    const sql = neon(c.env.DATABASE_URL as string);
    const tenantCount = await sql`SELECT COUNT(DISTINCT tenant_id) as count FROM users`;
    const userCount = await sql`SELECT COUNT(*) as count FROM users`;
    const scanCount = await sql`SELECT COUNT(*) as count FROM security_scans WHERE created_at >= NOW() - INTERVAL '7 days'`;
    const failedScans = await sql`SELECT COUNT(*) as count FROM security_scans WHERE created_at >= NOW() - INTERVAL '7 days' AND status != 'complete'`;
    const pausedCount = await sql`SELECT COUNT(*) as count FROM tenants WHERE paused_until IS NOT NULL AND paused_until > NOW()`;
    const pendingApprovals = await sql`SELECT COUNT(*) as count FROM approvals WHERE status = 'pending'`;
    const failedWebhooks = await sql`SELECT COUNT(*) as count FROM webhook_deliveries WHERE response_code != 200 AND attempted_at >= NOW() - INTERVAL '24 hours'`;
    const openErrors = await sql`SELECT COUNT(*) as count FROM error_log WHERE created_at >= NOW() - INTERVAL '24 hours'`;

    const revenueByPlan = await sql`SELECT plan, COUNT(*) as count FROM tenants GROUP BY plan`;

    const recentTenantsResult = await sql`
      SELECT t.id, t.name, t.slug, t.plan, t.created_at, u.email as owner_email
      FROM tenants t
      LEFT JOIN users u ON u.tenant_id = t.id AND u.role = 'owner'
      ORDER BY t.created_at DESC
      LIMIT 5
    `;

    const revenueByPlanMap: Record<string, number> = { free: 0, starter: 0, growth: 0, enterprise: 0 };
    for (const row of revenueByPlan) {
      revenueByPlanMap[row.plan] = parseInt(row.count);
    }

    const mrr = 0;

    return c.json({
      tenants_total: parseInt(tenantCount[0].count),
      tenants_active_7d: parseInt(tenantCount[0].count),
      tenants_paused: parseInt(pausedCount[0].count),
      users_total: parseInt(userCount[0].count),
      scans_total_7d: parseInt(scanCount[0].count),
      scans_failed_7d: parseInt(failedScans[0].count),
      revenue_mrr_cents: mrr,
      revenue_by_plan: revenueByPlanMap,
      pending_approvals: parseInt(pendingApprovals[0].count),
      failed_webhooks_24h: parseInt(failedWebhooks[0].count),
      open_errors_24h: parseInt(openErrors[0].count),
      recent_tenants: recentTenantsResult,
    });
  } catch (e) {
    console.error("Admin overview error:", e);
    return internal(c, e);
  }
});

// GET /api/admin/trends
router.get("/trends", requireSuperadmin, async (c: Context<RouteEnv>) => {
  try {
    const sql = neon(c.env.DATABASE_URL as string);
    const tenantsLast7d = await sql`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM tenants
      WHERE created_at >= NOW() - INTERVAL '7 days'
      GROUP BY DATE(created_at)
      ORDER BY date
    `;
    const scansLast7d = await sql`
      SELECT DATE(created_at) as date, COUNT(*) as count,
             SUM(CASE WHEN status != 'complete' THEN 1 ELSE 0 END) as failed
      FROM security_scans
      WHERE created_at >= NOW() - INTERVAL '7 days'
      GROUP BY DATE(created_at)
      ORDER BY date
    `;
    const mrrRows: { date: string; mrr_cents: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      mrrRows.push({ date: d.toISOString().slice(0, 10), mrr_cents: 0 });
    }

    return c.json({
      tenants_last_7d: tenantsLast7d.map((r: Record<string, unknown>) => ({
        date: String(r.date),
        count: parseInt(String(r.count)),
      })),
      scans_last_7d: scansLast7d.map((r: Record<string, unknown>) => ({
        date: String(r.date),
        count: parseInt(String(r.count)),
        failed: parseInt(String(r.failed)),
      })),
      mrr_last_7d: mrrRows,
    });
  } catch (e) {
    console.error("Admin trends error:", e);
    return internal(c, e);
  }
});

// GET /api/admin/tenants
router.get("/tenants", requireSuperadmin, async (c: Context<RouteEnv>) => {
  try {
    const sql = neon(c.env.DATABASE_URL as string);
    const q = c.req.query("q") || "";
    const plan = c.req.query("plan") || "";
    const limit = parseInt(c.req.query("limit") || "50");
    const offset = parseInt(c.req.query("offset") || "0");

    let query = sql`SELECT t.id, t.name, t.slug, t.plan, t.created_at, t.paused_until,
      (SELECT COUNT(*) FROM security_scans WHERE tenant_id = t.id AND created_at >= NOW() - INTERVAL '7 days') as scans_7d,
      (SELECT MAX(created_at) FROM security_scans WHERE tenant_id = t.id) as last_scan_at,
      (SELECT email FROM users WHERE tenant_id = t.id AND role = 'owner' LIMIT 1) as owner_email
      FROM tenants t WHERE 1=1`;

    if (q) {
      query = sql`SELECT t.id, t.name, t.slug, t.plan, t.created_at, t.paused_until,
        (SELECT COUNT(*) FROM security_scans WHERE tenant_id = t.id AND created_at >= NOW() - INTERVAL '7 days') as scans_7d,
        (SELECT MAX(created_at) FROM security_scans WHERE tenant_id = t.id) as last_scan_at,
        (SELECT email FROM users WHERE tenant_id = t.id AND role = 'owner' LIMIT 1) as owner_email
        FROM tenants t
        WHERE t.name ILIKE ${"%".concat(q).concat("%")}
          OR t.slug ILIKE ${"%".concat(q).concat("%")}
          OR t.id IN (
            SELECT tenant_id FROM users WHERE email ILIKE ${"%".concat(q).concat("%")}
          )`;
    }
    if (plan) {
      query = sql`SELECT t.id, t.name, t.slug, t.plan, t.created_at, t.paused_until,
        (SELECT COUNT(*) FROM security_scans WHERE tenant_id = t.id AND created_at >= NOW() - INTERVAL '7 days') as scans_7d,
        (SELECT MAX(created_at) FROM security_scans WHERE tenant_id = t.id) as last_scan_at,
        (SELECT email FROM users WHERE tenant_id = t.id AND role = 'owner' LIMIT 1) as owner_email
        FROM tenants t WHERE t.plan = ${plan}`;
    }

    const rows = await query;
    const total = rows.length;

    return c.json({ items: rows.slice(offset, offset + limit), total });
  } catch (e) {
    console.error("Admin tenants error:", e);
    return internal(c, e);
  }
});

// GET /api/admin/tenants/:id
router.get("/tenants/:id", requireSuperadmin, async (c: Context<RouteEnv>) => {
  try {
    const sql = neon(c.env.DATABASE_URL as string);
    const id = c.req.param("id");

    const [tenant] = await sql`SELECT * FROM tenants WHERE id = ${id}`;
    const users = await sql`SELECT id, email, role, is_superadmin FROM users WHERE tenant_id = ${id}`;
    const recentScans = await sql`SELECT id, target_url, status, findings, created_at FROM security_scans WHERE tenant_id = ${id} ORDER BY created_at DESC LIMIT 5`;
    const recentTrustEvents = await sql`SELECT id, event_type, created_at FROM trust_events WHERE tenant_id = ${id} ORDER BY created_at DESC LIMIT 10`;

    const [vendorCount] = await sql`SELECT COUNT(*) as count FROM vendors WHERE tenant_id = ${id}`;
    const [aiCount] = await sql`SELECT COUNT(*) as count FROM ai_systems WHERE tenant_id = ${id}`;
    const [shareLinkCount] = await sql`SELECT COUNT(*) as count FROM share_links WHERE tenant_id = ${id}`;

    return c.json({
      tenant,
      users,
      recent_scans: recentScans,
      recent_trust_events: recentTrustEvents,
      compliance_coverage: 0,
      vendors_count: parseInt(vendorCount?.count || "0"),
      ai_systems_count: parseInt(aiCount?.count || "0"),
      share_links_count: parseInt(shareLinkCount?.count || "0"),
    });
  } catch (e) {
    console.error("Admin tenant detail error:", e);
    return internal(c, e);
  }
});

// POST /api/admin/tenants/:id/suspend
router.post("/tenants/:id/suspend", requireSuperadmin, async (c: Context<RouteEnv>) => {
  try {
    const sql = neon(c.env.DATABASE_URL as string);
    const id = c.req.param("id");
    const body = ((await c.req.json()) || {}) as { reason?: string };
    const reason = body.reason || "";

    await sql`UPDATE tenants SET paused_until = NOW() + INTERVAL '1 year' WHERE id = ${id}`;

    await sql`
      INSERT INTO admin_audit_log (admin_user_id, action, target_type, target_id, metadata, created_at)
      VALUES (${c.get("userId")}, 'tenant_suspended', 'tenant', ${id}, ${JSON.stringify({ reason })}, NOW())
    `;

    return c.json({ success: true });
  } catch (e) {
    console.error("Admin suspend error:", e);
    return internal(c, e);
  }
});

// POST /api/admin/tenants/:id/activate
router.post("/tenants/:id/activate", requireSuperadmin, async (c: Context<RouteEnv>) => {
  try {
    const sql = neon(c.env.DATABASE_URL as string);
    const id = c.req.param("id");

    await sql`UPDATE tenants SET paused_until = NULL WHERE id = ${id}`;

    await sql`
      INSERT INTO admin_audit_log (admin_user_id, action, target_type, target_id, metadata, created_at)
      VALUES (${c.get("userId")}, 'tenant_activated', 'tenant', ${id}, '{}', NOW())
    `;

    return c.json({ success: true });
  } catch (e) {
    console.error("Admin activate error:", e);
    return internal(c, e);
  }
});

// DELETE /api/admin/tenants/:id
router.delete("/tenants/:id", requireSuperadmin, async (c: Context<RouteEnv>) => {
  try {
    const sql = neon(c.env.DATABASE_URL as string);
    const id = c.req.param("id");
    const body = ((await c.req.json()) || {}) as { confirm?: string };
    const confirm = body.confirm || "";

    const callerUserId = c.get("userId");
    const [tenant] = await sql`SELECT id, name FROM tenants WHERE id = ${id}`;
    if (!tenant) {
      return c.json({ error: "tenant_not_found", code: 404 }, 404);
    }
    if (confirm !== `DELETE ${tenant.name}`) {
      return c.json({ error: "confirmation_mismatch", code: 400 }, 400);
    }

    // Cannot delete caller's own tenant
    const [caller] = await sql`SELECT tenant_id FROM users WHERE id = ${callerUserId} LIMIT 1`;
    if (caller && caller.tenant_id === id) {
      return c.json({ error: "cannot_delete_own_tenant", code: 400 }, 400);
    }

    // Cannot delete last superadmin's tenant
    const [superCount] = await sql`SELECT COUNT(*)::int AS c FROM users WHERE is_superadmin = true`;
    const [tenantSuper] = await sql`SELECT COUNT(*)::int AS c FROM users WHERE tenant_id = ${id} AND is_superadmin = true`;
    if (parseInt(superCount.c) <= 1 && parseInt(tenantSuper.c) >= 1) {
      return c.json({ error: "cannot_delete_last_superadmin", code: 400 }, 400);
    }

    // Explicit deletes for NO ACTION FK tables
    await sql`DELETE FROM security_scans WHERE tenant_id = ${id}`;
    await sql`DELETE FROM compliance_tasks WHERE tenant_id = ${id}`;
    await sql`DELETE FROM users WHERE tenant_id = ${id}`;

    // Cleanup user-scoped rows for this tenant's users
    try { await sql`DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE tenant_id = ${id})`; } catch (e) { console.error("admin cleanup failed", e); }
    try { await sql`DELETE FROM user_mfa WHERE user_id IN (SELECT id FROM users WHERE tenant_id = ${id})`; } catch (e) { console.error("admin cleanup failed", e); }

    // Cascade cleanup: delete child rows from all tenant-scoped tables (some FKs are NO ACTION)
    const childTables = [
      "compliance_tasks", "security_scans", "users", "questionnaire_answers", "trust_events",
      "api_keys", "webhooks", "schedules", "alert_channels", "alert_deliveries", "scan_credentials",
      "invite_tokens", "scan_comments", "scan_assignments", "sso_configs", "tenant_keys",
      "remediation_proposals", "approvals", "vendors", "ai_systems", "questionnaire_reviews",
      "share_links", "risks", "document_evidence", "security_actions", "ai_reports",
      "evidence_graph", "risk_register", "compliance_evidence", "trust_center_views",
    ];
    for (const tbl of childTables) {
      try {
        await sql.unsafe(`DELETE FROM ${tbl} WHERE tenant_id = '${id}'`);
      } catch (e) {
        // rethrow so we see which table failed
        throw new Error(`cleanup ${tbl}: ${(e as { message?: string })?.message || e}`);
      }
    }

    await sql`DELETE FROM tenants WHERE id = ${id}`;

    await sql`
      INSERT INTO admin_audit_log (admin_user_id, action, target_type, target_id, metadata, created_at)
      VALUES (${callerUserId}, 'tenant_deleted', 'tenant', ${id}, ${JSON.stringify({ confirm })}, NOW())
    `;

    return c.json({ success: true });
  } catch (e) {
    console.error("Admin delete error:", e);
    return internal(c, e);
  }
});

// GET /api/admin/users
router.get("/users", requireSuperadmin, async (c: Context<RouteEnv>) => {
  try {
    const sql = neon(c.env.DATABASE_URL as string);
    const q = c.req.query("q") || "";
    const superadminFilter = c.req.query("superadmin");

    let users;
    if (q) {
      users = await sql`SELECT u.id, u.email, u.role, u.is_superadmin, u.tenant_id, u.created_at, u.last_login_at, t.name AS tenant_name FROM users u LEFT JOIN tenants t ON t.id = u.tenant_id WHERE u.email ILIKE ${"%".concat(q).concat("%")} OR u.role ILIKE ${"%".concat(q).concat("%")}`;
    } else if (superadminFilter !== undefined) {
      users = await sql`SELECT u.id, u.email, u.role, u.is_superadmin, u.tenant_id, u.created_at, u.last_login_at, t.name AS tenant_name FROM users u LEFT JOIN tenants t ON t.id = u.tenant_id WHERE u.is_superadmin = ${superadminFilter === "true"}`;
    } else {
      users = await sql`SELECT u.id, u.email, u.role, u.is_superadmin, u.tenant_id, u.created_at, u.last_login_at, t.name AS tenant_name FROM users u LEFT JOIN tenants t ON t.id = u.tenant_id`;
    }

    return c.json({ users });
  } catch (e) {
    console.error("Admin users error:", e);
    return internal(c, e);
  }
});

// POST /api/admin/users/:id/revoke-sessions
router.post("/users/:id/revoke-sessions", requireSuperadmin, async (c: Context<RouteEnv>) => {
  try {
    const sql = neon(c.env.DATABASE_URL as string);
    const id = c.req.param("id");

    await sql`UPDATE user_sessions SET revoked_at = NOW() WHERE user_id = ${id}`;

    await sql`
      INSERT INTO admin_audit_log (admin_user_id, action, target_type, target_id, metadata, created_at)
      VALUES (${c.get("userId")}, 'sessions_revoked', 'user', ${id}, '{}', NOW())
    `;

    return c.json({ success: true });
  } catch (e) {
    console.error("Admin revoke sessions error:", e);
    return internal(c, e);
  }
});

// GET /api/admin/audit
router.get("/audit", requireSuperadmin, async (c: Context<RouteEnv>) => {
  try {
    const sql = neon(c.env.DATABASE_URL as string);
    const limit = parseInt(c.req.query("limit") || "100");
    const offset = parseInt(c.req.query("offset") || "0");
    const actionFilter = c.req.query("action") || "";

    let logs;
    if (actionFilter) {
      logs = await sql`SELECT id, admin_user_id, action, target_type, target_id, metadata, created_at FROM admin_audit_log WHERE action = ${actionFilter} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`;
    } else {
      logs = await sql`SELECT id, admin_user_id, action, target_type, target_id, metadata, created_at FROM admin_audit_log ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`;
    }

    const [countRow] = actionFilter
      ? await sql`SELECT COUNT(*)::int AS c FROM admin_audit_log WHERE action = ${actionFilter}`
      : await sql`SELECT COUNT(*)::int AS c FROM admin_audit_log`;
    return c.json({ rows: logs, total: parseInt(countRow?.c || "0") });
  } catch (e) {
    console.error("Admin audit error:", e);
    return internal(c, e);
  }
});

// GET /api/admin/health
router.get("/health", requireSuperadmin, async (c: Context<RouteEnv>) => {
  try {
    const sql = neon(c.env.DATABASE_URL as string);
    const [dbResult] = await sql`SELECT 1 as test`;
    const dbOk = dbResult?.test === 1;

    const errorCount = await sql`SELECT COUNT(*) as count FROM error_log WHERE created_at >= NOW() - INTERVAL '24 hours'`;

    return c.json({
      db: { ok: dbOk },
      scanner: { ok: true },
      "5xx_24h": parseInt(errorCount[0]?.count || "0"),
      uptime: process.uptime(),
    });
  } catch (e) {
    console.error("Admin health error:", e);
    return internal(c, e);
  }
});

// GET /api/admin/support-queue
router.get("/support-queue", requireSuperadmin, async (c: Context<RouteEnv>) => {
  try {
    const sql = neon(c.env.DATABASE_URL as string);
    const tab = c.req.query("tab") || "";

    let webhooks: unknown[] = [], alerts: unknown[] = [], paused: unknown[] = [], pending: unknown[] = [], errors: unknown[] = [];

    if (tab === "failed_webhooks" || !tab) {
      webhooks = await sql`SELECT wd.id, wd.response_code as status_code, wd.attempted_at as created_at, w.tenant_id FROM webhook_deliveries wd LEFT JOIN webhooks w ON w.id = wd.webhook_id WHERE wd.response_code != 200 ORDER BY wd.attempted_at DESC LIMIT 20`;
    }
    if (tab === "failed_alerts" || !tab) {
      alerts = await sql`SELECT id, tenant_id, status, attempted_at as created_at FROM alert_deliveries WHERE status != 'delivered' ORDER BY attempted_at DESC LIMIT 20`;
    }
    if (tab === "paused_tenants" || !tab) {
      paused = await sql`SELECT id, name, paused_until, created_at FROM tenants WHERE paused_until IS NOT NULL AND paused_until > NOW()`;
    }
    if (tab === "pending_approvals" || !tab) {
      pending = await sql`SELECT id, tenant_id, action_type, payload, status, created_at FROM approvals WHERE status = 'pending' LIMIT 20`;
    }
    if (tab === "recent_errors" || !tab) {
      errors = await sql`SELECT id, tenant_id, error_message, created_at FROM error_log ORDER BY created_at DESC LIMIT 20`;
    }

    return c.json({
      failed_webhooks: webhooks,
      failed_alerts: alerts,
      paused_tenants: paused,
      pending_approvals: pending,
      recent_errors: errors,
    });
  } catch (e) {
    console.error("Admin support-queue error:", e);
    return internal(c, e);
  }
});


export { router as adminRouter };
