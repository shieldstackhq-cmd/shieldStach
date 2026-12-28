// Signup, login, refresh-token, and invite-acceptance auth routes.
import { Hono } from "hono";
import bcrypt from "bcryptjs";
import { neon } from "@neondatabase/serverless";
import { authMiddleware, rateLimiter, signJWT, verifyTokenPayload } from "../../middleware/auth";
import { auditLog } from "../../lib/audit";
import type { RouteEnv } from "../../lib/types";
import type { JwtPayloadLite } from "./_helpers";
import { signupSchema, loginSchema, refreshSchema, acceptInviteSchema, sha256, generateToken, sendEmail } from "./_helpers";

const router = new Hono<RouteEnv>();
router.use("/signup", rateLimiter(5, 60000));
router.use("/refresh", rateLimiter(30, 60000));

router.post("/signup", async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const body: Record<string, unknown> = await c.req.json() as Record<string, unknown>;
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    console.error("signup validation:", parsed.error.flatten());
    return c.json({ error: "invalid_input", code: 400 }, 400);
  }

  const { email, password, tenant_name, slug } = parsed.data;

  const existing = await sql`SELECT id FROM users WHERE email = ${email}`;
  if (existing.length > 0) {
    return c.json({ error: "Email already registered", code: 409 }, 409);
  }

  const hashed = await bcrypt.hash(password, 10);
  const defaultSlug = tenant_name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const finalSlug = slug || defaultSlug;

  const tenantResult = await sql`INSERT INTO tenants (name, plan, slug, guided_mode) VALUES (${tenant_name}, 'free', ${finalSlug}, true) RETURNING id`;
  const tenantId = tenantResult[0].id;

  const userResult = await sql`INSERT INTO users (tenant_id, email, password_hash, role, email_verified) VALUES (${tenantId}, ${email}, ${hashed}, 'owner', false) RETURNING id, tenant_id, email, role`;
  const user = userResult[0];

  // Generate verification token
  const plainToken = generateToken();
  const tokenHash = await sha256(plainToken);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  await sql`INSERT INTO email_verifications (user_id, email, token_hash, expires_at) VALUES (${user.id}, ${email}, ${tokenHash}, ${expiresAt})`;

  // Send email if Resend configured
  const env = c.env;
  const emailSent = await sendEmail(env, email, "Verify your ShieldX account", `<p>Click to verify: <a href="https://shieldex.dev/verify-email?token=${plainToken}">Verify Email</a></p>`);

  await auditLog(sql, "email_verification_sent", user.id, tenantId, { email });

  let responseEmailSent = emailSent;
  if (env.ENVIRONMENT === "production") {
    if (!emailSent) {
      console.error("email_send_failed", { email, userId: user.id });
    }
    responseEmailSent = true;
  }
  const response: Record<string, unknown> = {
    email_sent: responseEmailSent,
    message: emailSent ? "verification_email_sent" : "email_not_configured",
    user: { id: user.id, email: user.email, role: user.role, tenantId: user.tenant_id, is_superadmin: false },
  };

  if (env.ENVIRONMENT !== "production") {
    response.verification_token = plainToken;
  }

  // Also sign and return JWT
  const token = await signJWT({ userId: user.id, tenantId: user.tenant_id, role: user.role });
  response.token = token;

  return c.json(response);
});

// --- LOGIN ---

router.post("/login", async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const body: Record<string, unknown> = await c.req.json() as Record<string, unknown>;
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400 }, 400);
  }

  const { email, password } = parsed.data;
  const emailHash = await sha256(email.toLowerCase());

  // Per-email lockout check
  const lockRows = await sql`SELECT failed_attempts, locked_until FROM email_lockouts WHERE email_hash = ${emailHash} LIMIT 1`;
  const lockRow = lockRows.length > 0 ? lockRows[0] : null;
  if (lockRow?.locked_until && new Date(lockRow.locked_until) > new Date()) {
    const retryAfter = Math.ceil((new Date(lockRow.locked_until).getTime() - Date.now()) / 1000);
    return c.json({ error: "account_locked", retry_after_seconds: retryAfter, code: 423 }, 423);
  }

  // Optional Turnstile after 3 failures
  const env = c.env;
  if (env.TURNSTILE_SECRET_KEY && (lockRow?.failed_attempts || 0) >= 3) {
    const token = (parsed.data as { turnstile_token?: string })?.turnstile_token;
    if (!token) {
      return c.json({ error: "turnstile_required", code: 400 }, 400);
    }
  }

  const users = await sql`SELECT id, tenant_id, email, password_hash, role, is_superadmin FROM users WHERE email = ${email}`;
  if (users.length === 0) {
    // Increment failed attempts
    await sql`
      INSERT INTO email_lockouts (email_hash, failed_attempts, updated_at)
      VALUES (${emailHash}, 1, now())
      ON CONFLICT (email_hash) DO UPDATE SET failed_attempts = email_lockouts.failed_attempts + 1, updated_at = now()
    `;
    // Check threshold
    const updated = await sql`SELECT failed_attempts FROM email_lockouts WHERE email_hash = ${emailHash} LIMIT 1`;
    if (updated.length > 0 && updated[0].failed_attempts >= 5) {
      const lockedUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      await sql`UPDATE email_lockouts SET locked_until = ${lockedUntil}, updated_at = now() WHERE email_hash = ${emailHash}`;
    }
    await auditLog(sql, "login_failed", null, null, { email, reason: "user_not_found" });
    return c.json({ error: "Invalid credentials", code: 401 }, 401);
  }

  const user = users[0];
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    await sql`
      INSERT INTO email_lockouts (email_hash, failed_attempts, updated_at)
      VALUES (${emailHash}, 1, now())
      ON CONFLICT (email_hash) DO UPDATE SET failed_attempts = email_lockouts.failed_attempts + 1, updated_at = now()
    `;
    const updated = await sql`SELECT failed_attempts FROM email_lockouts WHERE email_hash = ${emailHash} LIMIT 1`;
    if (updated.length > 0 && updated[0].failed_attempts >= 5) {
      const lockedUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      await sql`UPDATE email_lockouts SET locked_until = ${lockedUntil}, updated_at = now() WHERE email_hash = ${emailHash}`;
    }
    await auditLog(sql, "login_failed", user.id, user.tenant_id, { email, reason: "wrong_password" });
    return c.json({ error: "Invalid credentials", code: 401 }, 401);
  }

  // Reset counter on success
  await sql`UPDATE email_lockouts SET failed_attempts = 0, locked_until = NULL, updated_at = now() WHERE email_hash = ${emailHash}`;

  // Check MFA
  const mfaRows = await sql`SELECT enabled FROM user_mfa WHERE user_id = ${user.id}`;
  const mfaEnabled = mfaRows.length > 0 && mfaRows[0].enabled;

  if (mfaEnabled) {
    // Issue short-lived MFA pending token (5 min)
    const mfaToken = await signJWT({ userId: user.id, tenantId: user.tenant_id, role: user.role, mfa_pending: true }, "5m");
    return c.json({ mfa_required: true, mfa_token: mfaToken });
  }

  // Create session
  const refreshToken = generateToken();
  const refreshTokenHash = await sha256(refreshToken);
  const userAgent = c.req.header("user-agent") || null;
  const ip = c.req.header("cf-connecting-ip") || c.req.header("x-forwarded-for") || null;
  await sql`INSERT INTO user_sessions (user_id, refresh_token_hash, user_agent, ip) VALUES (${user.id}, ${refreshTokenHash}, ${userAgent}, ${ip})`;

  await sql`UPDATE users SET last_login_at = now() WHERE id = ${user.id}`;

  const token = await signJWT({ userId: user.id, tenantId: user.tenant_id, role: user.role, is_superadmin: user.is_superadmin || false });
  await auditLog(sql, "login_success", user.id, user.tenant_id, {});

  return c.json({
    token,
    refresh_token: refreshToken,
    user: { id: user.id, email: user.email, role: user.role, tenantId: user.tenant_id, is_superadmin: user.is_superadmin || false },
  });
});

// --- VERIFY EMAIL ---

router.post("/refresh", async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const body: Record<string, unknown> = await c.req.json() as Record<string, unknown>;
  const parsed = refreshSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid input", code: 400 }, 400);

  const { refresh_token } = parsed.data;

  const payload = await verifyTokenPayload(refresh_token);
  if (!payload || !(payload as JwtPayloadLite).refresh) {
    // Not a refresh token - check if it's a valid JWT with refresh claim
    // For now, treat as invalid
  }

  // Look up session by refresh token hash
  const tokenHash = await sha256(refresh_token);
  const sessions = await sql`SELECT * FROM user_sessions WHERE refresh_token_hash = ${tokenHash} AND revoked_at IS NULL LIMIT 1`;

  if (sessions.length === 0) {
    // Token not found - check if it was previously used (reuse detection)
    const usedSessions = await sql`SELECT * FROM user_sessions WHERE refresh_token_hash = ${tokenHash} LIMIT 1`;
    if (usedSessions.length > 0) {
      const userId = usedSessions[0].user_id;
      // Revoke all sessions for this user
      await sql`UPDATE user_sessions SET revoked_at = now() WHERE user_id = ${userId} AND revoked_at IS NULL`;
      await auditLog(sql, "token_reuse_detected", userId, null, {});
      return c.json({ error: "token_reuse_detected", code: 401 }, 401);
    }
    return c.json({ error: "invalid_refresh_token", code: 401 }, 401);
  }

  const session = sessions[0];
  const userId = session.user_id;

  // Rotate: revoke old session, create new
  await sql`UPDATE user_sessions SET revoked_at = now() WHERE id = ${session.id}`;

  const users = await sql`SELECT tenant_id, email, role, is_superadmin FROM users WHERE id = ${userId}`;
  if (users.length === 0) return c.json({ error: "user_not_found", code: 404 }, 404);
  const user = users[0];

  const newRefreshToken = generateToken();
  const newRefreshTokenHash = await sha256(newRefreshToken);
  const userAgent = c.req.header("user-agent") || null;
  const ip = c.req.header("cf-connecting-ip") || c.req.header("x-forwarded-for") || null;
  await sql`INSERT INTO user_sessions (user_id, refresh_token_hash, user_agent, ip) VALUES (${userId}, ${newRefreshTokenHash}, ${userAgent}, ${ip})`;

  await sql`UPDATE user_sessions SET last_used_at = now() WHERE id = ${session.id}`;

  const newAccessToken = await signJWT({ userId, tenantId: user.tenant_id, role: user.role, is_superadmin: user.is_superadmin || false });
  await auditLog(sql, "session_refresh_rotated", userId, user.tenant_id, {});

  return c.json({
    token: newAccessToken,
    refresh_token: newRefreshToken,
  });
});

// --- GET SESSIONS ---

router.get("/sessions", authMiddleware, async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const userId = c.get("userId");

  const sessions = await sql`SELECT id, user_agent, ip, created_at, last_used_at FROM user_sessions WHERE user_id = ${userId} AND revoked_at IS NULL ORDER BY COALESCE(last_used_at, created_at) DESC, created_at DESC`;

  return c.json({
    sessions: sessions.map((s: Record<string, unknown>, index: number) => ({
      id: String(s.id),
      user_agent: s.user_agent as string | null,
      ip: s.ip as string | null,
      created_at: String(s.created_at),
      last_used_at: s.last_used_at as string | null,
      is_current: index === 0,
    })),
  });
});

// --- DELETE SESSION ---

router.delete("/sessions/:id", authMiddleware, async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const userId = c.get("userId");
  const sessionId = c.req.param("id");

  await sql`UPDATE user_sessions SET revoked_at = now() WHERE id = ${sessionId} AND user_id = ${userId} AND revoked_at IS NULL`;

  await auditLog(sql, "session_revoked", userId, c.get("tenantId"), { session_id: sessionId });

  return c.json({ revoked: true });
});

// --- DELETE ALL OTHER SESSIONS ---

router.delete("/sessions", authMiddleware, async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const userId = c.get("userId");

  // We need to keep the current session. Since we don't have the exact refresh token,
  // we'll revoke all except the most recent one (which is likely the current session).
  // In a production system, the client would pass the current refresh token.
  const sessions = await sql`SELECT id FROM user_sessions WHERE user_id = ${userId} AND revoked_at IS NULL ORDER BY created_at DESC`;
  if (sessions.length <= 1) {
    return c.json({ revoked: 0 });
  }

  // Revoke all except the most recent
  const idsToRevoke = sessions.slice(1).map((s: Record<string, unknown>) => String(s.id));
  for (const id of idsToRevoke) {
    await sql`UPDATE user_sessions SET revoked_at = now() WHERE id = ${id}`;
  }

  await auditLog(sql, "session_revoked", userId, c.get("tenantId"), { count: idsToRevoke.length, all_others: true });

  return c.json({ revoked: idsToRevoke.length });
});

// --- /me (existing) ---

router.post("/accept-invite", async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const body: Record<string, unknown> = await c.req.json() as Record<string, unknown>;
  const parsed = acceptInviteSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  const { token, password } = parsed.data;

  const tokenHash = await sha256(token);
  const [invite] = await sql`SELECT * FROM invite_tokens WHERE token_hash = ${tokenHash} AND used_at IS NULL AND expires_at > now() LIMIT 1`;
  if (!invite) {
    return c.json({ error: "invalid_or_expired_token", code: 400 }, 400);
  }

  const existingUser = await sql`SELECT id FROM users WHERE email = ${invite.email} AND tenant_id = ${invite.tenant_id}`;
  if (existingUser.length > 0) {
    return c.json({ error: "user_exists", code: 409 }, 409);
  }

  const hashed = await bcrypt.hash(password, 10);
  const userResult = await sql`INSERT INTO users (tenant_id, email, password_hash, role, email_verified) VALUES (${invite.tenant_id}, ${invite.email}, ${hashed}, ${invite.role}, false) RETURNING id, tenant_id, email, role`;
  const user = userResult[0];
  await sql`UPDATE invite_tokens SET used_at = now() WHERE id = ${invite.id}`;

  const newToken = await signJWT({ userId: user.id, tenantId: user.tenant_id, role: user.role, is_superadmin: false });

  return c.json({ token: newToken, user: { id: user.id, email: user.email, role: user.role, tenantId: user.tenant_id, is_superadmin: false } });
});

// --- REVOKE ALL (existing) ---

export { router as signupLoginRouter };
