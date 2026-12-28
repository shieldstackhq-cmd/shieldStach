// Auditor invite, list, revoke, extend, preview, and invite-acceptance routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { authMiddleware, requireAdminOrAbove, signJWT } from "../middleware/auth";
import { auditLog } from "../lib/audit";
import { sendEmail, sha256, generateToken } from "./auth/_helpers";
import type { RouteEnv } from "../lib/types";

const tenantsRouter = new Hono<RouteEnv>();
const authRouter = new Hono<RouteEnv>();

const INVITABLE_PLANS = ["starter", "growth", "enterprise"];
const ACCESS_DAYS = 90;
const INVITE_TTL_DAYS = 14;

async function findValidInvite(sql: any, token: string) {
  const tokenHash = await sha256(token);
  const rows = await sql`
    SELECT ai.id, ai.tenant_id, ai.auditor_email, ai.expires_at AS invite_expires_at, t.name AS tenant_name
    FROM auditor_invites ai
    JOIN tenants t ON t.id = ai.tenant_id
    WHERE ai.token_hash = ${tokenHash} AND ai.used_at IS NULL AND ai.expires_at > now()
    LIMIT 1
  `;
  return (rows as any[])[0] || null;
}

// POST /api/tenants/auditors/invite {auditor_email}
tenantsRouter.post("/tenants/auditors/invite", authMiddleware, requireAdminOrAbove, async (c) => {
  const tenantId = c.get("tenantId");
  const userId = c.get("userId");
  if (!tenantId) return c.json({ error: "Missing tenantId", code: 400 }, 400);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch { // fail-open: invalid JSON handled below
    return c.json({ error: "Invalid JSON", code: 400 }, 400);
  }
  const parsed = z.object({ auditor_email: z.string().email() }).strict().safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  const sql = neon(c.env.DATABASE_URL);
  const [tenant] = await sql`SELECT name, plan FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  if (!tenant) return c.json({ error: "tenant_not_found", code: 404 }, 404);
  if (!INVITABLE_PLANS.includes(String(tenant.plan || "free"))) {
    return c.json({ error: "plan_forbidden", code: 403 }, 403);
  }

  const plainToken = generateToken();
  const tokenHash = await sha256(plainToken);
  const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const inviteUrl = `https://shieldex.dev/auditor/accept?token=${plainToken}`;

  await sql`
    INSERT INTO auditor_invites (tenant_id, auditor_email, invited_by, token_hash, expires_at)
    VALUES (${tenantId}, ${parsed.data.auditor_email}, ${userId}, ${tokenHash}, ${expiresAt})
  `;
  await auditLog(sql, "auditor_invited", userId || null, tenantId, { auditor_email: parsed.data.auditor_email }, "auditor");

  const tenantName = String(tenant.name || "your tenant");
  let emailSent = false;
  if (c.env.RESEND_API_KEY) {
    emailSent = await sendEmail(
      c.env,
      parsed.data.auditor_email,
      `You've been invited to review ${tenantName} evidence on ShieldX`,
      `<p>You have been invited to a read-only evidence room for ${tenantName} on ShieldX.</p>
<p>Read-only access. 90 days. You cannot edit data, see billing, or manage the team.</p>
<p><a href="${inviteUrl}">Accept the auditor invitation</a></p>
<p>This invitation expires on ${expiresAt}.</p>`
    );
  }

  const response: Record<string, unknown> = {
    invite_url: inviteUrl,
    expires_at: expiresAt,
    email_sent: emailSent,
  };
  if (!emailSent) {
    response.message = c.env.RESEND_API_KEY ? "email_send_failed" : "email_not_configured";
  }
  return c.json(response);
});

// GET /api/tenants/auditors — list auditor users in tenant
tenantsRouter.get("/tenants/auditors", authMiddleware, requireAdminOrAbove, async (c) => {
  const tenantId = c.get("tenantId");
  if (!tenantId) return c.json({ error: "Missing tenantId", code: 400 }, 400);
  const sql = neon(c.env.DATABASE_URL);
  const rows = await sql`
    SELECT id, email, role, created_at, auditor_expires_at, last_login_at
    FROM users
    WHERE tenant_id = ${tenantId} AND role = 'auditor'
    ORDER BY created_at ASC
  `;
  return c.json(rows);
});

// DELETE /api/tenants/auditors/:id — revoke auditor by setting expiry to now
tenantsRouter.delete("/tenants/auditors/:id", authMiddleware, requireAdminOrAbove, async (c) => {
  const tenantId = c.get("tenantId");
  const auditorId = c.req.param("id");
  if (!tenantId) return c.json({ error: "Missing tenantId", code: 400 }, 400);
  const sql = neon(c.env.DATABASE_URL);

  const [row] = await sql`
    UPDATE users SET auditor_expires_at = now()
    WHERE id = ${auditorId} AND tenant_id = ${tenantId} AND role = 'auditor'
    RETURNING id, email, auditor_expires_at
  `;
  if (!row) return c.json({ error: "auditor_not_found", code: 404 }, 404);
  try {
    await sql`UPDATE user_sessions SET revoked_at = now() WHERE user_id = ${auditorId} AND revoked_at IS NULL`;
  } catch (e) {
    // fail-open: expiry check still blocks the auditor token
    console.error("Auditor session revoke failed:", e);
  }
  await auditLog(sql, "auditor_revoked", c.get("userId") || null, tenantId, { auditor_id: auditorId }, "auditor");
  return c.json({ success: true, revoked: true, auditor_expires_at: row.auditor_expires_at });
});

// PATCH /api/tenants/auditors/:id {extend_days: 30..90}
tenantsRouter.patch("/tenants/auditors/:id", authMiddleware, requireAdminOrAbove, async (c) => {
  const tenantId = c.get("tenantId");
  const auditorId = c.req.param("id");
  if (!tenantId) return c.json({ error: "Missing tenantId", code: 400 }, 400);

  let body: unknown;
  try {
    body = await c.req.json();
  } catch { // fail-open: invalid JSON handled below
    return c.json({ error: "Invalid JSON", code: 400 }, 400);
  }
  const parsed = z.object({ extend_days: z.number().int().min(30).max(90) }).strict().safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  const sql = neon(c.env.DATABASE_URL);
  const [row] = await sql`
    UPDATE users
    SET auditor_expires_at = GREATEST(COALESCE(auditor_expires_at, now()), now()) + (${parsed.data.extend_days} * INTERVAL '1 day')
    WHERE id = ${auditorId} AND tenant_id = ${tenantId} AND role = 'auditor'
    RETURNING id, email, auditor_expires_at
  `;
  if (!row) return c.json({ error: "auditor_not_found", code: 404 }, 404);
  await auditLog(sql, "auditor_extended", c.get("userId") || null, tenantId, { auditor_id: auditorId, extend_days: parsed.data.extend_days }, "auditor");
  return c.json(row);
});

// GET /api/auth/auditor-invite?token= — public invite preview for accept page
authRouter.get("/auditor-invite", async (c) => {
  const token = c.req.query("token") || "";
  if (!token) return c.json({ error: "invalid_or_expired_invite", code: 400 }, 400);
  const sql = neon(c.env.DATABASE_URL);
  const invite = await findValidInvite(sql, token);
  if (!invite) return c.json({ error: "invalid_or_expired_invite", code: 400 }, 400);
  return c.json({
    tenant_name: invite.tenant_name,
    email: invite.auditor_email,
    invite_expires_at: new Date(invite.invite_expires_at).toISOString(),
    access_expires_at: new Date(Date.now() + ACCESS_DAYS * 24 * 60 * 60 * 1000).toISOString(),
    access_days: ACCESS_DAYS,
  });
});

// POST /api/auth/accept-auditor-invite {token, password}
authRouter.post("/accept-auditor-invite", async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch { // fail-open: invalid JSON handled below
    return c.json({ error: "Invalid JSON", code: 400 }, 400);
  }
  const parsed = z.object({ token: z.string().min(1), password: z.string().min(8) }).strict().safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  const sql = neon(c.env.DATABASE_URL);
  const invite = await findValidInvite(sql, parsed.data.token);
  if (!invite) return c.json({ error: "invalid_or_expired_invite", code: 400 }, 400);

  const existing = await sql`SELECT id FROM users WHERE tenant_id = ${invite.tenant_id} AND email = ${invite.auditor_email} LIMIT 1`;
  if (existing.length > 0) {
    return c.json({ error: "user_exists", code: 409 }, 409);
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const expiresAt = new Date(Date.now() + ACCESS_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const [user] = await sql`
    INSERT INTO users (tenant_id, email, password_hash, role, email_verified, auditor_expires_at)
    VALUES (${invite.tenant_id}, ${invite.auditor_email}, ${passwordHash}, 'auditor', true, ${expiresAt})
    RETURNING id, tenant_id, email, role, auditor_expires_at
  `;
  await sql`UPDATE auditor_invites SET used_at = now() WHERE id = ${invite.id}`;
  await auditLog(sql, "auditor_invite_accepted", user.id, user.tenant_id, { auditor_email: user.email }, "auditor");

  const token = await signJWT(
    { userId: user.id, tenantId: user.tenant_id, role: "auditor", is_superadmin: false },
    "12h"
  );

  return c.json({
    token,
    user: {
      id: user.id,
      email: user.email,
      role: "auditor",
      tenantId: user.tenant_id,
      auditor_expires_at: user.auditor_expires_at ? new Date(user.auditor_expires_at).toISOString() : null,
    },
  });
});

export { tenantsRouter as auditorTenantsRouter, authRouter as auditorAuthRouter };
