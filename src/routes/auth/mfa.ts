// MFA setup, verification, disable, recovery, status, and step-up routes.
import { Hono } from "hono";
import type { Context } from "hono";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { neon, neon as neonImport } from "@neondatabase/serverless";
import { authMiddleware, rateLimiter, signJWT, verifyTokenPayload } from "../../middleware/auth";
import { auditLog } from "../../lib/audit";
import type { RouteEnv, Bindings } from "../../lib/types";
import type { JwtPayloadLite } from "./_helpers";
import {
  signupSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema, mfaVerifySetupSchema, mfaDisableSchema, mfaVerifyLoginSchema, mfaRecoverSchema, mfaRegenerateSchema, refreshSchema, changePasswordSchema, changeEmailSchema, acceptInviteSchema, sha256, generateToken, generateBase32Secret, encryptSecret, decryptSecret, getMfaKey, totpVerify, totpVerifyAsync, sendEmail,
} from "./_helpers";

const router = new Hono<RouteEnv>();
router.use("/mfa/verify-login", rateLimiter(10, 60000));

router.post("/mfa/setup", authMiddleware, async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const userId = c.get("userId");
  const tenantId = c.get("tenantId");

  const users = await sql`SELECT email FROM users WHERE id = ${userId}`;
  if (users.length === 0) return c.json({ error: "user_not_found", code: 404 }, 404);
  const email = users[0].email;

  const secretBytes = new Uint8Array(20) as Uint8Array<ArrayBuffer>;
  crypto.getRandomValues(secretBytes);
  const secret = generateBase32Secret(secretBytes);

  const env = c.env;
  const key = await getMfaKey(env);
  const { enc, iv } = await encryptSecret(secret, key);

  await sql`INSERT INTO user_mfa (user_id, totp_secret_enc, totp_secret_iv, enabled) VALUES (${userId}, ${enc}, ${iv}, false) ON CONFLICT (user_id) DO UPDATE SET totp_secret_enc = ${enc}, totp_secret_iv = ${iv}, enabled = false, updated_at = now()`;

  const otpauthUrl = `otpauth://totp/ShieldX:${email}?secret=${secret}&issuer=ShieldX`;

  return c.json({ otpauth_url: otpauthUrl, secret });
});

// --- MFA VERIFY SETUP ---

router.post("/mfa/verify-setup", authMiddleware, async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const userId = c.get("userId");
  const tenantId = c.get("tenantId");

  const body: Record<string, unknown> = await c.req.json() as Record<string, unknown>;
  const parsed = mfaVerifySetupSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid input", code: 400 }, 400);

  const { code } = parsed.data;

  const mfaRows = await sql`SELECT * FROM user_mfa WHERE user_id = ${userId}`;
  if (mfaRows.length === 0) return c.json({ error: "mfa_not_setup", code: 400 }, 400);
  const mfa = mfaRows[0];

  const env = c.env;
  const key = await getMfaKey(env);
  const secret = await decryptSecret(mfa.totp_secret_enc, mfa.totp_secret_iv, key);

  // Check last used code (replay protection)
  if (mfa.last_used_code_hash) {
    const codeHash = await sha256(code);
    if (codeHash === mfa.last_used_code_hash) {
      return c.json({ error: "code_already_used", code: 400 }, 400);
    }
  }

  const valid = await totpVerifyAsync(secret, code, 1);
  if (!valid) return c.json({ error: "invalid_code", code: 400 }, 400);

  // Generate recovery codes
  const recoveryCodes: string[] = [];
  const recoveryHashes: string[] = [];
  for (let i = 0; i < 10; i++) {
    const codeBytes = new Uint8Array(8);
    crypto.getRandomValues(codeBytes);
    const rc = Array.from(codeBytes).map(b => b.toString(16).padStart(2, "0")).join("");
    recoveryCodes.push(rc);
    recoveryHashes.push(await sha256(rc));
  }

  const codeHash = await sha256(code);
  await sql`UPDATE user_mfa SET enabled = true, recovery_codes_hashed = ${recoveryHashes}, last_used_code_hash = ${codeHash}, updated_at = now() WHERE user_id = ${userId}`;

  await auditLog(sql, "mfa_enabled", userId, tenantId, {});

  return c.json({ enabled: true, recovery_codes: recoveryCodes });
});

// --- MFA DISABLE ---

router.post("/mfa/disable", authMiddleware, async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const userId = c.get("userId");
  const tenantId = c.get("tenantId");

  const body: Record<string, unknown> = await c.req.json() as Record<string, unknown>;
  const parsed = mfaDisableSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid input", code: 400 }, 400);

  const { code, password } = parsed.data;

  const users = await sql`SELECT password_hash FROM users WHERE id = ${userId}`;
  if (users.length === 0) return c.json({ error: "user_not_found", code: 404 }, 404);
  const validPassword = await bcrypt.compare(password, users[0].password_hash);
  if (!validPassword) return c.json({ error: "invalid_password", code: 401 }, 401);

  const mfaRows = await sql`SELECT * FROM user_mfa WHERE user_id = ${userId}`;
  if (mfaRows.length === 0 || !mfaRows[0].enabled) return c.json({ error: "mfa_not_enabled", code: 400 }, 400);

  const mfa = mfaRows[0];
  const env = c.env;
  const key = await getMfaKey(env);
  const secret = await decryptSecret(mfa.totp_secret_enc, mfa.totp_secret_iv, key);

  const validCode = await totpVerifyAsync(secret, code, 1);
  if (!validCode) {
    // Check recovery code
    const codeHash = await sha256(code);
    if (!mfa.recovery_codes_hashed.includes(codeHash)) {
      return c.json({ error: "invalid_code", code: 400 }, 400);
    }
  }

  await sql`UPDATE user_mfa SET enabled = false, recovery_codes_hashed = '{}', updated_at = now() WHERE user_id = ${userId}`;

  await auditLog(sql, "mfa_disabled", userId, tenantId, {});

  return c.json({ disabled: true });
});

// --- MFA VERIFY LOGIN ---

router.post("/mfa/verify-login", async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const body: Record<string, unknown> = await c.req.json() as Record<string, unknown>;
  const parsed = mfaVerifyLoginSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid input", code: 400 }, 400);

  const { mfa_token, code } = parsed.data;

  const payload = await verifyTokenPayload(mfa_token);
  if (!payload || !(payload as JwtPayloadLite).mfa_pending) {
    return c.json({ error: "invalid_mfa_token", code: 401 }, 401);
  }

  const userId = (payload as JwtPayloadLite).userId;
  const tenantId = (payload as JwtPayloadLite).tenantId;
  const role = (payload as JwtPayloadLite).role;

  // Check lockout
  const mfaRows = await sql`SELECT * FROM user_mfa WHERE user_id = ${userId}`;
  if (mfaRows.length === 0 || !mfaRows[0].enabled) {
    return c.json({ error: "mfa_not_enabled", code: 400 }, 400);
  }
  const mfa = mfaRows[0];

  if (mfa.locked_until && new Date(mfa.locked_until) > new Date()) {
    return c.json({ error: "account_locked", locked_until: mfa.locked_until, code: 423 }, 423);
  }

  const env = c.env;
  const key = await getMfaKey(env);
  const secret = await decryptSecret(mfa.totp_secret_enc, mfa.totp_secret_iv, key);

  const valid = await totpVerifyAsync(secret, code, 1);
  if (!valid) {
    const newAttempts = (mfa.failed_attempts || 0) + 1;
    let lockedUntil = null;
    if (newAttempts >= 5) {
      lockedUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      await auditLog(sql, "login_locked", userId, tenantId, { attempts: newAttempts });
    }
    await sql`UPDATE user_mfa SET failed_attempts = ${newAttempts}, locked_until = ${lockedUntil}, updated_at = now() WHERE user_id = ${userId}`;
    await auditLog(sql, "login_failed", userId, tenantId, { reason: "invalid_mfa_code" });
    return c.json({ error: "invalid_code", code: 401 }, 401);
  }

  // Reset failed attempts
  await sql`UPDATE user_mfa SET failed_attempts = 0, locked_until = null, updated_at = now() WHERE user_id = ${userId}`;

  // Get user email
  const users = await sql`SELECT email FROM users WHERE id = ${userId}`;
  const email = users[0]?.email;

  // Create session
  const refreshToken = generateToken();
  const refreshTokenHash = await sha256(refreshToken);
  const userAgent = c.req.header("user-agent") || null;
  const ip = c.req.header("cf-connecting-ip") || c.req.header("x-forwarded-for") || null;
  await sql`INSERT INTO user_sessions (user_id, refresh_token_hash, user_agent, ip) VALUES (${userId}, ${refreshTokenHash}, ${userAgent}, ${ip})`;

  await sql`UPDATE users SET last_login_at = now() WHERE id = ${userId}`;

  const token = await signJWT({ userId, tenantId, role, mfa_verified: true, is_superadmin: false });
  await auditLog(sql, "login_success", userId, tenantId, { mfa: true });

  return c.json({
    token,
    refresh_token: refreshToken,
    user: { id: userId, email, role, tenantId, is_superadmin: false },
  });
});

// --- MFA RECOVER ---

router.post("/mfa/recover", async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const body: Record<string, unknown> = await c.req.json() as Record<string, unknown>;
  const parsed = mfaRecoverSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid input", code: 400 }, 400);

  const { mfa_token, recovery_code } = parsed.data;

  const payload = await verifyTokenPayload(mfa_token);
  if (!payload || !(payload as JwtPayloadLite).mfa_pending) {
    return c.json({ error: "invalid_mfa_token", code: 401 }, 401);
  }

  const userId = (payload as JwtPayloadLite).userId;
  const tenantId = (payload as JwtPayloadLite).tenantId;
  const role = (payload as JwtPayloadLite).role;

  const mfaRows = await sql`SELECT * FROM user_mfa WHERE user_id = ${userId}`;
  if (mfaRows.length === 0) return c.json({ error: "mfa_not_enabled", code: 400 }, 400);
  const mfa = mfaRows[0];

  const codeHash = await sha256(recovery_code);
  if (!mfa.recovery_codes_hashed.includes(codeHash)) {
    await auditLog(sql, "login_failed", userId, tenantId, { reason: "invalid_recovery_code" });
    return c.json({ error: "invalid_recovery_code", code: 400 }, 400);
  }

  // Remove used recovery code
  const newCodes = mfa.recovery_codes_hashed.filter((h: string) => h !== codeHash);
  await sql`UPDATE user_mfa SET recovery_codes_hashed = ${newCodes}, updated_at = now() WHERE user_id = ${userId}`;

  const users = await sql`SELECT email FROM users WHERE id = ${userId}`;
  const email = users[0]?.email;

  // Create session
  const refreshToken = generateToken();
  const refreshTokenHash = await sha256(refreshToken);
  const userAgent = c.req.header("user-agent") || null;
  const ip = c.req.header("cf-connecting-ip") || c.req.header("x-forwarded-for") || null;
  await sql`INSERT INTO user_sessions (user_id, refresh_token_hash, user_agent, ip) VALUES (${userId}, ${refreshTokenHash}, ${userAgent}, ${ip})`;

  await sql`UPDATE users SET last_login_at = now() WHERE id = ${userId}`;

  const token = await signJWT({ userId, tenantId, role, mfa_verified: true, is_superadmin: false });
  await auditLog(sql, "mfa_recovery_used", userId, tenantId, {});

  return c.json({
    token,
    refresh_token: refreshToken,
    user: { id: userId, email, role, tenantId },
  });
});

// --- MFA REGENERATE RECOVERY CODES ---

router.post("/mfa/regenerate-recovery-codes", authMiddleware, async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const userId = c.get("userId");
  const tenantId = c.get("tenantId");

  const body: Record<string, unknown> = await c.req.json() as Record<string, unknown>;
  const parsed = mfaRegenerateSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid input", code: 400 }, 400);

  const { code } = parsed.data;

  const mfaRows = await sql`SELECT * FROM user_mfa WHERE user_id = ${userId}`;
  if (mfaRows.length === 0 || !mfaRows[0].enabled) return c.json({ error: "mfa_not_enabled", code: 400 }, 400);

  const mfa = mfaRows[0];
  const env = c.env;
  const key = await getMfaKey(env);
  const secret = await decryptSecret(mfa.totp_secret_enc, mfa.totp_secret_iv, key);

  const valid = await totpVerifyAsync(secret, code, 1);
  if (!valid) return c.json({ error: "invalid_code", code: 400 }, 400);

  const recoveryCodes: string[] = [];
  const recoveryHashes: string[] = [];
  for (let i = 0; i < 10; i++) {
    const codeBytes = new Uint8Array(8);
    crypto.getRandomValues(codeBytes);
    const rc = Array.from(codeBytes).map(b => b.toString(16).padStart(2, "0")).join("");
    recoveryCodes.push(rc);
    recoveryHashes.push(await sha256(rc));
  }

  await sql`UPDATE user_mfa SET recovery_codes_hashed = ${recoveryHashes}, updated_at = now() WHERE user_id = ${userId}`;

  return c.json({ recovery_codes: recoveryCodes });
});

// --- REFRESH TOKEN ---

router.get("/mfa/status", authMiddleware, async (c) => {
  const userId = c.get("userId");
  const sql = neon(c.env.DATABASE_URL);
  const rows = await sql`SELECT enabled FROM user_mfa WHERE user_id = ${userId} LIMIT 1`;
  const enabled = rows.length > 0 && rows[0].enabled === true;
  return c.json({ enabled });
});

// --- ACCEPT INVITE (existing) ---

router.post("/revoke-all", authMiddleware, async (c) => {
  return c.json({ success: true, revoked: 0 });
});

// --- MFA STEP-UP ---

router.post("/mfa/step-up", authMiddleware, async (c) => {
  const sql = neon(c.env.DATABASE_URL);
  const userId = c.get("userId");
  const tenantId = c.get("tenantId");
  const role = c.get("role");

  const body: Record<string, unknown> = await c.req.json() as Record<string, unknown>;
  const code = typeof body.code === "string" ? body.code : "";
  if (!code) return c.json({ error: "missing_code", code: 400 }, 400);

  const mfaRows = await sql`SELECT * FROM user_mfa WHERE user_id = ${userId}`;
  if (mfaRows.length === 0 || !mfaRows[0].enabled) {
    // MFA not enabled, no step-up needed - return token with mfa_verified
    const token = await signJWT({ userId, tenantId, role, mfa_verified: true }, "5m");
    return c.json({ token });
  }

  const mfa = mfaRows[0];
  const env = c.env;
  const key = await getMfaKey(env);
  const secret = await decryptSecret(mfa.totp_secret_enc, mfa.totp_secret_iv, key);

  const valid = await totpVerifyAsync(secret, code, 1);
  if (!valid) {
    // Check recovery code
    const codeHash = await sha256(code);
    if (!mfa.recovery_codes_hashed.includes(codeHash)) {
      return c.json({ error: "invalid_code", code: 401 }, 401);
    }
    // Remove used recovery code
    const newCodes = mfa.recovery_codes_hashed.filter((h: string) => h !== codeHash);
    await sql`UPDATE user_mfa SET recovery_codes_hashed = ${newCodes}, updated_at = now() WHERE user_id = ${userId}`;
  }

  const token = await signJWT({ userId, tenantId, role, mfa_verified: true }, "5m");
  return c.json({ token });
});

export { router as mfaRouter };
