// Current user, logout, and change-password auth routes.
import { Hono } from "hono";
import bcrypt from "bcryptjs";
import { neon } from "@neondatabase/serverless";
import { authMiddleware } from "../../middleware/auth";
import { auditLog } from "../../lib/audit";
import type { RouteEnv } from "../../lib/types";
import { changePasswordSchema, sha256 } from "./_helpers";

const router = new Hono<RouteEnv>();

router.post("/change-password", authMiddleware, async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const userId = c.get("userId");
  const tenantId = c.get("tenantId");

  const body: Record<string, unknown> = await c.req.json() as Record<string, unknown>;
  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);

  const { current_password, new_password, current_refresh_token } = parsed.data;

  const commonPasswords = ["password", "12345678", "qwertyui", "password1", "letmein1", "admin123", "welcome1"];
  if (commonPasswords.includes(new_password.toLowerCase())) {
    return c.json({ error: "password_too_common", code: 400 }, 400);
  }

  const users = await sql`SELECT password_hash FROM users WHERE id = ${userId}`;
  if (users.length === 0) return c.json({ error: "user_not_found", code: 404 }, 404);

  const valid = await bcrypt.compare(current_password, users[0].password_hash);
  if (!valid) return c.json({ error: "invalid_current_password", code: 401 }, 401);

  const hashed = await bcrypt.hash(new_password, 10);
  await sql`UPDATE users SET password_hash = ${hashed} WHERE id = ${userId}`;

  // Revoke all sessions except current
  if (current_refresh_token) {
    const currentHash = await sha256(current_refresh_token);
    await sql`UPDATE user_sessions SET revoked_at = now() WHERE user_id = ${userId} AND revoked_at IS NULL AND refresh_token_hash != ${currentHash}`;
  } else {
    // Revoke all except most recent
    const sessions = await sql`SELECT id FROM user_sessions WHERE user_id = ${userId} AND revoked_at IS NULL ORDER BY created_at DESC`;
    if (sessions.length > 1) {
      const idsToRevoke = sessions.slice(1).map((s: Record<string, unknown>) => String(s.id));
      for (const id of idsToRevoke) {
        await sql`UPDATE user_sessions SET revoked_at = now() WHERE id = ${id}`;
      }
    }
  }

  await auditLog(sql, "password_changed", userId, tenantId, {});
  return c.json({ changed: true });
});

// --- LOGOUT ---

router.post("/logout", authMiddleware, async (c) => {
  return c.json({ success: true });
});

// --- CHANGE EMAIL ---

router.get("/me", authMiddleware, async (c) => {
  const tenantId = c.get("tenantId");
  const userId = c.get("userId");
  const role = c.get("role");

  const sql = neon(c.env.DATABASE_URL);
  const users = await sql`SELECT email_verified FROM users WHERE id = ${userId}`;
  const emailVerified = users.length > 0 ? users[0].email_verified : false;

  return c.json({ user: { id: userId, tenantId, role, email_verified: emailVerified } });
});

export { router as meRouter };
