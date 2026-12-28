// Feature flag public and superadmin management routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware } from "../middleware/auth";
import { isEnabled, getAllFlags, invalidateCache } from "../lib/feature-flags";

const router = new Hono();

// GET /api/feature-flags/public — no auth, returns all flags
router.get("/public", async (c) => {
  const env = c.env as any;
  const flags = await getAllFlags(env);
  return c.json({ flags });
});

// GET /api/feature-flags — admin only
router.get("/", authMiddleware, async (c) => {
  const role = (c as any).get("role");
  if (role !== "admin") {
    return c.json({ error: "forbidden", code: 403 }, 403);
  }
  const env = c.env as any;
  const flags = await getAllFlags(env);
  const sql = neon(env.DATABASE_URL);
  const rows = await sql`SELECT key, enabled, description, updated_at FROM feature_flags ORDER BY key`;
  return c.json({ flags: rows });
});

// PATCH /api/feature-flags/:key — admin only
router.patch("/:key", authMiddleware, async (c) => {
  const role = (c as any).get("role");
  if (role !== "admin") {
    return c.json({ error: "forbidden", code: 403 }, 403);
  }
  const key = c.req.param("key");
  const body = await c.req.json() as { enabled: boolean };
  const env = c.env as any;
  const sql = neon(env.DATABASE_URL);
  await sql`UPDATE feature_flags SET enabled = ${body.enabled}, updated_at = now() WHERE key = ${key}`;
  invalidateCache();
  return c.json({ key, enabled: body.enabled });
});

export default router;
