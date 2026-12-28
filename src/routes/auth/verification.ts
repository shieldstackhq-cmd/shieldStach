// Email verification, resend, password reset, and change-email routes.
import { Hono } from "hono";
import bcrypt from "bcryptjs";
import { neon } from "@neondatabase/serverless";
import { authMiddleware, rateLimiter } from "../../middleware/auth";
import { auditLog } from "../../lib/audit";
import type { RouteEnv } from "../../lib/types";
import { forgotPasswordSchema, resetPasswordSchema, changeEmailSchema, sha256, generateToken, sendEmail } from "./_helpers";

const router = new Hono<RouteEnv>();
router.use("/forgot-password", rateLimiter(3, 300000));

router.get("/verify-email", async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const token = c.req.query("token");
  if (!token) {
    return c.json({ error: "missing_token", code: 400 }, 400);
  }

  const tokenHash = await sha256(token);
  const rows = await sql`SELECT * FROM email_verifications WHERE token_hash = ${tokenHash} AND used_at IS NULL AND expires_at > now() LIMIT 1`;
  if (rows.length === 0) {
    return c.json({ error: "invalid_or_expired_token", code: 400 }, 400);
  }

  const ev = rows[0];
  // If this verification was for an email change, update the user's email
  await sql`UPDATE users SET email = ${ev.email}, email_verified = true WHERE id = ${ev.user_id}`;
  await sql`UPDATE email_verifications SET used_at = now() WHERE id = ${ev.id}`;

  await auditLog(sql, "email_verified", ev.user_id, null, { email: ev.email });

  return c.json({ verified: true });
});

// --- RESEND VERIFICATION ---

router.post("/resend-verification", authMiddleware, async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const userId = c.get("userId");
  const tenantId = c.get("tenantId");

  const users = await sql`SELECT id, email, email_verified FROM users WHERE id = ${userId}`;
  if (users.length === 0) {
    return c.json({ error: "user_not_found", code: 404 }, 404);
  }
  const user = users[0];
  if (user.email_verified) {
    return c.json({ error: "already_verified", code: 400 }, 400);
  }

  const plainToken = generateToken();
  const tokenHash = await sha256(plainToken);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  await sql`INSERT INTO email_verifications (user_id, email, token_hash, expires_at) VALUES (${user.id}, ${user.email}, ${tokenHash}, ${expiresAt})`;

  const env = c.env;
  const emailSent = await sendEmail(env, user.email, "Verify your ShieldX account", `<p>Click to verify: <a href="https://shieldex.dev/verify-email?token=${plainToken}">Verify Email</a></p>`);

  await auditLog(sql, "email_verification_sent", user.id, tenantId, { email: user.email });

  let responseEmailSent = emailSent;
  if (env.ENVIRONMENT === "production") {
    if (!emailSent) {
      console.error("email_send_failed", { email: user.email, userId });
    }
    responseEmailSent = true;
  }
  const response: Record<string, unknown> = { email_sent: responseEmailSent, message: emailSent ? "verification_email_sent" : "email_not_configured" };
  if (env.ENVIRONMENT !== "production") {
    response.verification_token = plainToken;
  }
  return c.json(response);
});

// --- FORGOT PASSWORD ---

router.post("/forgot-password", async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const body: Record<string, unknown> = await c.req.json() as Record<string, unknown>;
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400 }, 400);
  }

  const { email } = parsed.data;
  const users = await sql`SELECT id, tenant_id, email FROM users WHERE email = ${email}`;

  if (users.length > 0) {
    const user = users[0];
    const plainToken = generateToken();
    const tokenHash = await sha256(plainToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    await sql`INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (${user.id}, ${tokenHash}, ${expiresAt})`;

    const env = c.env;
    await sendEmail(env, email, "Reset your ShieldX password", `<p>Click to reset: <a href="https://shieldex.dev/reset-password?token=${plainToken}">Reset Password</a></p>`);
    await auditLog(sql, "password_reset_requested", user.id, user.tenant_id, { email });
  }

  return c.json({ sent: true });
});

// --- RESET PASSWORD ---

router.post("/reset-password", async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const body: Record<string, unknown> = await c.req.json() as Record<string, unknown>;
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  const { token, new_password } = parsed.data;

  // Common password blocklist
  const commonPasswords = ["password", "12345678", "qwertyui", "password1", "letmein1", "admin123", "welcome1"];
  if (commonPasswords.includes(new_password.toLowerCase())) {
    return c.json({ error: "password_too_common", code: 400 }, 400);
  }

  const tokenHash = await sha256(token);
  const rows = await sql`SELECT * FROM password_resets WHERE token_hash = ${tokenHash} AND used_at IS NULL AND expires_at > now() LIMIT 1`;
  if (rows.length === 0) {
    return c.json({ error: "invalid_or_expired_token", code: 400 }, 400);
  }

  const pr = rows[0];
  const hashed = await bcrypt.hash(new_password, 10);
  await sql`UPDATE users SET password_hash = ${hashed} WHERE id = ${pr.user_id}`;
  await sql`UPDATE password_resets SET used_at = now() WHERE id = ${pr.id}`;

  // Revoke all sessions
  await sql`UPDATE user_sessions SET revoked_at = now() WHERE user_id = ${pr.user_id} AND revoked_at IS NULL`;

  await auditLog(sql, "password_reset_completed", pr.user_id, null, {});

  return c.json({ reset: true });
});

// --- CHANGE PASSWORD ---

router.post("/change-email", authMiddleware, async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const userId = c.get("userId");
  const tenantId = c.get("tenantId");

  const body: Record<string, unknown> = await c.req.json() as Record<string, unknown>;
  const parsed = changeEmailSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);

  const { new_email, password } = parsed.data;

  const users = await sql`SELECT email, password_hash FROM users WHERE id = ${userId}`;
  if (users.length === 0) return c.json({ error: "user_not_found", code: 404 }, 404);
  const user = users[0];

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return c.json({ error: "invalid_password", code: 401 }, 401);

  // Check if email already in use
  const existing = await sql`SELECT id FROM users WHERE email = ${new_email}`;
  if (existing.length > 0) return c.json({ error: "email_already_registered", code: 409 }, 409);

  const plainToken = generateToken();
  const tokenHash = await sha256(plainToken);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  await sql`INSERT INTO email_verifications (user_id, email, token_hash, expires_at) VALUES (${userId}, ${new_email}, ${tokenHash}, ${expiresAt})`;

  // Set email_verified=false
  await sql`UPDATE users SET email_verified = false WHERE id = ${userId}`;

  const env = c.env;
  const emailSent = await sendEmail(env, new_email, "Verify your new ShieldX email", `<p>Click to verify: <a href="https://shieldex.dev/verify-email?token=${plainToken}">Verify Email</a></p>`);

  await auditLog(sql, "email_change_requested", userId, tenantId, { new_email });

  let responseEmailSent = emailSent;
  if (env.ENVIRONMENT === "production") {
    if (!emailSent) console.error("email_send_failed", { email: new_email, userId });
    responseEmailSent = true;
  }
  const response: Record<string, unknown> = { email_sent: responseEmailSent, message: emailSent ? "verification_email_sent" : "email_not_configured" };
  if (env.ENVIRONMENT !== "production") {
    response.verification_token = plainToken;
  }
  return c.json(response);
});

export { router as verificationRouter };
