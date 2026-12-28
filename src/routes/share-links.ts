// Share link create, list, revoke, and event-history routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware } from "../middleware/auth";
import { z } from "zod";
import crypto from "node:crypto";

const router = new Hono();

function sha256(s: string): string {
  return crypto.createHash("sha256").update(s).digest("hex");
}

const createSchema = z.object({
  label: z.string().max(120).optional(),
  expires_days: z.number().int().min(1).max(30),
}).strict();

// POST /api/share-links — create
router.post("/", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const sql = neon((c.env as any).DATABASE_URL);

  // Plan check: starter+
  const [tenant] = await sql`SELECT plan FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  const plan = tenant?.plan ?? "free";
  if (plan === "free") {
    return c.json({ error: "plan_forbidden", code: 403 }, 403);
  }
  // Share link cap: 10 active links max
  const [countRow] = await sql`SELECT COUNT(*)::int AS c FROM share_links WHERE tenant_id = ${tenantId} AND revoked_at IS NULL`;
  const activeCount = Number(countRow?.c || 0);
  if (activeCount >= 10) {
    return c.json({ error: "max_active_share_links", code: 400 }, 400);
  }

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

  const label = parsed.data.label ?? null;
  const days = parsed.data.expires_days;
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

  // generate 32-byte hex token
  const plain = crypto.randomBytes(32).toString("hex");
  const hash = sha256(plain);

  const rows = await sql`
    INSERT INTO share_links (tenant_id, token_hash, label, expires_at)
    VALUES (${tenantId}, ${hash}, ${label}, ${expiresAt})
    RETURNING id, expires_at
  `;
  const id = rows[0]?.id;
  const url = `https://shieldex.dev/share/${plain}`;

  return c.json({ id, url, expires_at: rows[0]?.expires_at ?? expiresAt });
});

// GET /api/share-links — list
router.get("/", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const sql = neon((c.env as any).DATABASE_URL);
  const rows = await sql`
    SELECT sl.id, sl.label, sl.expires_at, sl.revoked_at, sl.created_at,
           (SELECT COUNT(*)::int FROM share_link_events e WHERE e.share_link_id = sl.id) AS view_count
    FROM share_links sl
    WHERE sl.tenant_id = ${tenantId}
    ORDER BY sl.created_at DESC
  `;
  return c.json(rows);
});

// DELETE /api/share-links/:id — revoke
router.delete("/:id", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  const sql = neon((c.env as any).DATABASE_URL);
  const rows = await sql`
    UPDATE share_links SET revoked_at = now()
    WHERE id = ${id} AND tenant_id = ${tenantId} AND revoked_at IS NULL
    RETURNING id
  `;
  if (rows.length === 0) {
    return c.json({ error: "not_found", code: 404 }, 404);
  }
  return c.json({ ok: true });
});

// GET /api/share-links/:id/events
router.get("/:id/events", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  const sql = neon((c.env as any).DATABASE_URL);
  // verify ownership
  const linkRows = await sql`SELECT id FROM share_links WHERE id = ${id} AND tenant_id = ${tenantId} LIMIT 1`;
  if (linkRows.length === 0) {
    return c.json({ error: "not_found", code: 404 }, 404);
  }
  const events = await sql`
    SELECT id, event, ip, user_agent, created_at
    FROM share_link_events
    WHERE share_link_id = ${id}
    ORDER BY created_at DESC
  `;
  return c.json(events);
});

export { router as shareLinksRouter };
