// 30-day Growth pilot activation, status, and admin activation list routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { requireSuperadmin } from "../middleware/auth";
import { auditLog } from "../lib/audit";
import type { RouteEnv } from "../lib/types";

const router = new Hono<RouteEnv>();

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const PILOT_DURATION_DAYS = 30;
const ACTIVATE_RATE_LIMIT = 3;

// In-memory rate limit: 3 activation attempts per hour per IP.
const activateBuckets = new Map<string, number[]>();

function checkActivateRateLimit(ip: string): { limited: boolean; retryAfter: number } {
  const now = Date.now();
  const hits = (activateBuckets.get(ip) || []).filter((t) => now - t < HOUR_MS);
  if (hits.length >= ACTIVATE_RATE_LIMIT) {
    activateBuckets.set(ip, hits);
    const retryAfter = Math.max(1, Math.ceil((HOUR_MS - (now - hits[0])) / 1000));
    return { limited: true, retryAfter };
  }
  hits.push(now);
  activateBuckets.set(ip, hits);
  if (activateBuckets.size > 1000) {
    for (const [key, value] of activateBuckets) {
      if (value.every((t) => now - t >= HOUR_MS)) activateBuckets.delete(key);
    }
  }
  return { limited: false, retryAfter: 0 };
}

// POST /api/pilot/activate — start a 30-day Growth pilot for the tenant (idempotent)
router.post("/activate", async (c) => {
  const ip = c.req.header("cf-connecting-ip") || c.req.header("x-forwarded-for") || "unknown";
  const rate = checkActivateRateLimit(ip);
  if (rate.limited) {
    return c.json(
      { error: "rate_limited", retry_after: rate.retryAfter, code: 429 },
      429,
      { "Retry-After": String(rate.retryAfter) }
    );
  }

  const tenantId = c.get("tenantId");
  const userId = c.get("userId");
  if (!tenantId) {
    return c.json({ error: "Missing tenantId", code: 400 }, 400);
  }

  const sql = neon(c.env.DATABASE_URL);
  const [tenant] = await sql`SELECT id, plan, pilot_ends_at FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  if (!tenant) {
    return c.json({ error: "tenant_not_found", code: 404 }, 404);
  }

  const now = Date.now();
  const pilotEnds = tenant.pilot_ends_at ? new Date(tenant.pilot_ends_at) : null;
  if (pilotEnds && pilotEnds.getTime() > now) {
    return c.json({ error: "pilot_already_active", code: 409, ends_at: pilotEnds.toISOString() }, 409);
  }

  const priorRows = await sql`SELECT id FROM pilot_activations WHERE tenant_id = ${tenantId} LIMIT 1`;
  if (priorRows.length > 0 || pilotEnds) {
    return c.json({ error: "pilot_already_used", code: 409 }, 409);
  }

  if (tenant.plan === "starter" || tenant.plan === "growth" || tenant.plan === "enterprise") {
    return c.json({ error: "paid_plan_active", code: 409 }, 409);
  }

  const endsAt = new Date(now + PILOT_DURATION_DAYS * DAY_MS).toISOString();
  await sql`UPDATE tenants SET plan = 'growth', pilot_ends_at = ${endsAt} WHERE id = ${tenantId}`;
  await sql`
    INSERT INTO pilot_activations (tenant_id, started_at, ends_at, source)
    VALUES (${tenantId}, now(), ${endsAt}, 'web')
  `;
  await auditLog(sql, "pilot_activated", userId || null, tenantId, { ends_at: endsAt, source: "web" }, "pilot");

  return c.json({ activated: true, ends_at: endsAt, plan: "growth" });
});

// GET /api/pilot/status — current tenant pilot state
router.get("/status", async (c) => {
  const tenantId = c.get("tenantId");
  if (!tenantId) {
    return c.json({ error: "Missing tenantId", code: 400 }, 400);
  }

  const sql = neon(c.env.DATABASE_URL);
  const [tenant] = await sql`SELECT plan, pilot_ends_at FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  if (!tenant) {
    return c.json({ error: "tenant_not_found", code: 404 }, 404);
  }

  const now = Date.now();
  const endsDate = tenant.pilot_ends_at ? new Date(tenant.pilot_ends_at) : null;
  const active = Boolean(endsDate && endsDate.getTime() > now);
  const priorRows = await sql`SELECT id FROM pilot_activations WHERE tenant_id = ${tenantId} LIMIT 1`;
  const endsAt = endsDate ? endsDate.toISOString() : null;
  const daysRemaining = active && endsDate ? Math.ceil((endsDate.getTime() - now) / DAY_MS) : null;

  return c.json({
    active,
    plan: tenant.plan || "free",
    ends_at: endsAt,
    days_remaining: daysRemaining,
    used: priorRows.length > 0 || endsDate !== null,
  });
});

// GET /api/pilot/activations — admin only list of pilot activations
router.get("/activations", requireSuperadmin, async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const activations = await sql`
    SELECT p.id, p.tenant_id, t.name AS tenant_name,
      (
        SELECT u.email FROM users u
        WHERE u.tenant_id = t.id
        ORDER BY CASE WHEN u.role = 'owner' THEN 0 ELSE 1 END, u.created_at ASC
        LIMIT 1
      ) AS email,
      p.started_at, p.ends_at, p.source,
      (p.ends_at > now()) AS active
    FROM pilot_activations p
    JOIN tenants t ON t.id = p.tenant_id
    ORDER BY p.created_at DESC
    LIMIT 200
  `;
  const [countRow] = await sql`SELECT COUNT(*)::int AS c FROM pilot_activations WHERE ends_at > now()`;
  return c.json({
    activations,
    active_count: countRow?.c ?? 0,
  });
});

export { router as pilotRouter };
