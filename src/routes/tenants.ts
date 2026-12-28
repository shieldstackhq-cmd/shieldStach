// Tenant settings, members, invites, export, pause, downgrade, and pricing routes.
import { Hono } from "hono";
import { authMiddleware, requireAdminOrAbove } from "../middleware/auth";
import { z } from "zod";
import { sql } from "../lib/db";
import bcrypt from "bcryptjs";

const router = new Hono();

const settingsSchema = z.object({
  name: z.string().min(1).optional(),
  public_trust: z.boolean().optional(),
  trust_center_config: z.object({
    logo_url: z.string().optional(),
    primary_color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
    show_scan_status: z.boolean().optional(),
    show_compliance: z.boolean().optional(),
    custom_domain: z.string().optional(),
    primary_target_domain: z.string().optional(),
    security_contact_email: z.string().optional(),
  }).optional(),
  guided_mode: z.boolean().optional(),
}).strict();

// DELETE /api/tenants/me — delete tenant and all scoped rows
const deleteMeSchema = z.object({ confirm: z.string().min(1) }).strict();

router.delete("/me", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const userId = (c as any).get("userId");

  let body: unknown;
  try { body = await c.req.json(); } catch { return c.json({ error: "Invalid JSON", code: 400 }, 400); }
  const parsed = deleteMeSchema.safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);

  // Step-up auth check
  const mfaRows = await sql`SELECT enabled FROM user_mfa WHERE user_id = ${userId} AND enabled = true`;
  if (mfaRows.length > 0 && !(c as any).get("mfa_verified")) {
    return c.json({ error: "mfa_step_up_required", challenge: "mfa_verify", code: 403 }, 403);
  }

  if (!tenantId) {
    return c.json({ error: "Missing tenantId", code: 400 }, 400);
  }

  // Verify tenant name matches confirm
  const tenantRows = await sql`SELECT name, slug FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  if (tenantRows.length === 0) return c.json({ error: "tenant_not_found", code: 404 }, 404);
  const tenantName = tenantRows[0].name;
  const expectedConfirm = `DELETE ${tenantName}`;
  if (parsed.data.confirm !== expectedConfirm) {
    return c.json({ error: "confirmation_mismatch", expected: expectedConfirm, code: 400 }, 400);
  }

  // Block deleting the last superadmin's tenant
  const superadminCount = await sql`SELECT count(*) AS c FROM users WHERE is_superadmin = true`;
  const callerIsSuperadmin = (c as any).get("is_superadmin");
  if (callerIsSuperadmin && (superadminCount[0]?.c ?? 0) <= 1) {
    return c.json({ error: "cannot_delete_last_superadmin", code: 400 }, 400);
  }

  // Block if caller is the only admin/owner in tenant
  const adminCount = await sql`SELECT count(*) AS c FROM users WHERE tenant_id = ${tenantId} AND (role = 'admin' OR role = 'owner')`;
  if ((adminCount[0]?.c ?? 0) <= 1) {
    return c.json({ error: "cannot_delete_own_tenant", code: 400 }, 400);
  }

  await sql`DELETE FROM trust_events WHERE tenant_id = ${tenantId}`;
  await sql`DELETE FROM audit_logs WHERE tenant_id = ${tenantId}`;
  await sql`DELETE FROM users WHERE tenant_id = ${tenantId}`;
  await sql`DELETE FROM security_scans WHERE tenant_id = ${tenantId}`;
  await sql`DELETE FROM questionnaire_answers WHERE tenant_id = ${tenantId}`;
  await sql`DELETE FROM compliance_tasks WHERE tenant_id = ${tenantId}`;
  await sql`DELETE FROM tenants WHERE id = ${tenantId}`;

  return c.json({ success: true, deletedTenantId: tenantId });
});

// GET /api/tenants/me — get current tenant info
router.get("/me", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const userId = (c as any).get("userId");

  if (!tenantId) {
    return c.json({ error: "Missing tenantId", code: 400 }, 400);
  }

  const rows = await sql`
    SELECT name, slug, plan, public_trust, trust_center_config, guided_mode, paused_until, pilot_ends_at FROM tenants WHERE id = ${tenantId} LIMIT 1
  `;
  const userRows = await sql`SELECT is_superadmin, email_verified, email, role, auditor_expires_at FROM users WHERE id = ${userId} LIMIT 1`;
  const emailVerified = userRows.length > 0 ? userRows[0].email_verified : false;
  const isSuperadmin = userRows.length > 0 ? userRows[0].is_superadmin : false;
  const callerRole = String(userRows[0]?.role || (c as any).get("role") || "");
  const tenant = rows[0];
  if (callerRole === "auditor") {
    return c.json({
      tenantId,
      userId,
      name: tenant?.name || null,
      slug: tenant?.slug || null,
      plan: tenant?.plan || "free",
      role: "auditor",
      email: userRows[0]?.email || null,
      auditor_expires_at: userRows[0]?.auditor_expires_at ? new Date(userRows[0].auditor_expires_at).toISOString() : null,
      is_superadmin: false,
    });
  }
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
  const thisMonthScans = await sql`SELECT count(*) AS c FROM security_scans WHERE tenant_id = ${tenantId} AND created_at >= ${monthStart}`;
  const plan = tenant?.plan || 'free';
  const scanLimit = plan === 'free' ? 1 : plan === 'starter' ? 10 : plan === 'growth' ? 100 : -1;

  return c.json({
    tenantId,
    userId,
    name: tenant?.name || null,
    slug: tenant?.slug || null,
    plan,
    scans_this_month: thisMonthScans[0]?.c ?? 0,
    scan_limit: scanLimit,
    public_trust: tenant?.public_trust === true,
    trust_center_config: tenant?.trust_center_config || {},
    guided_mode: tenant?.guided_mode === true,
    paused_until: tenant?.paused_until || null,
    pilot_ends_at: tenant?.pilot_ends_at ? new Date(tenant.pilot_ends_at).toISOString() : null,
    role: callerRole || null,
    email_verified: emailVerified,
    is_superadmin: isSuperadmin,
  });
});

// PATCH /api/tenants/me — update tenant settings (public_trust and trust_center_config)
router.patch("/me", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");

  if (!tenantId) {
    return c.json({ error: "Missing tenantId", code: 400 }, 400);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "Invalid JSON", code: 400 }, 400);
  }

  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  if (parsed.data.trust_center_config?.custom_domain) {
    return c.json({ error: "custom_domain_not_implemented", code: 501 }, 501);
  }

  // Handle name (organization name) update separately
  if (parsed.data.name !== undefined) {
    await sql`UPDATE tenants SET name = ${parsed.data.name} WHERE id = ${tenantId}`;
  }

  // Handle public_trust update separately
  if (parsed.data.public_trust !== undefined) {
    await sql`UPDATE tenants SET public_trust = ${parsed.data.public_trust} WHERE id = ${tenantId}`;
  }

  // Handle trust_center_config update separately (merge with existing)
  if (parsed.data.trust_center_config !== undefined) {
    const [existing] = await sql`SELECT trust_center_config FROM tenants WHERE id = ${tenantId} LIMIT 1`;
    const merged = { ...(existing?.trust_center_config || {}), ...parsed.data.trust_center_config };
    await sql`UPDATE tenants SET trust_center_config = ${JSON.stringify(merged)}::jsonb WHERE id = ${tenantId}`;
  }

  // Handle guided_mode update
  if (parsed.data.guided_mode !== undefined) {
    await sql`UPDATE tenants SET guided_mode = ${parsed.data.guided_mode} WHERE id = ${tenantId}`;
  }

  // Fetch updated tenant
  const rows = await sql`SELECT id, name, slug, public_trust, trust_center_config FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  const tenant = rows[0];

  return c.json({
    tenantId: tenant?.id || tenantId,
    name: tenant?.name || null,
    slug: tenant?.slug || null,
    public_trust: tenant?.public_trust === true,
    trust_center_config: tenant?.trust_center_config || {},
    guided_mode: tenant?.guided_mode === true,
    paused_until: tenant?.paused_until || null,
  });
});

// POST /api/tenants/me/region {region}
router.post("/me/region", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const body = await c.req.json() as { region: string };

  if (body.region === "eu-west-1") {
    return c.json({ error: "eu_residency_unavailable", message: "EU residency is not available on the current plan; contact founder.", code: 400 }, 400);
  }

  await sql`UPDATE tenants SET region = ${body.region} WHERE id = ${tenantId}`;
  return c.json({ success: true, region: body.region });
});

// POST /api/tenants/invite {email, role}
const inviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(["admin", "member", "viewer"]).default("member"),
}).strict();

router.post("/invite", authMiddleware, requireAdminOrAbove, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const userId = (c as any).get("userId");

  let body: unknown;
  try {
    body = await c.req.json();
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "Invalid JSON", code: 400 }, 400);
  }

  const parsed = inviteSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  const { email, role } = parsed.data;

  // Check if email already has a user in this tenant
  const existingUser = await sql`SELECT id FROM users WHERE email = ${email} AND tenant_id = ${tenantId}`;
  if (existingUser.length > 0) {
    return c.json({ error: "user_exists", code: 409 }, 409);
  }

  // Generate token: crypto.randomUUID() + random hex (32 bytes)
  const randomBytes = new Uint8Array(32);
  crypto.getRandomValues(randomBytes);
  const randomHex = Array.from(randomBytes).map(b => b.toString(16).padStart(2, '0')).join('');
  const plainToken = crypto.randomUUID() + randomHex;

  // Store sha256 hash in invite_tokens
  const tokenHash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(plainToken))
    .then(buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join(''));

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await sql`INSERT INTO invite_tokens (tenant_id, email, role, token_hash, expires_at) VALUES (${tenantId}, ${email}, ${role}, ${tokenHash}, ${expiresAt})`;

  const inviteUrl = `https://shieldex.dev/accept-invite?token=${plainToken}`;

  return c.json({ invite_url: inviteUrl });
});

// GET /api/tenants/members
router.get("/members", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const members = await sql`SELECT id, email, role, created_at FROM users WHERE tenant_id = ${tenantId} ORDER BY created_at ASC`;
  return c.json(members);
});

// PATCH /api/tenants/members/:id {role}
router.patch("/members/:id", authMiddleware, requireAdminOrAbove, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const memberId = c.req.param("id");

  let body: unknown;
  try {
    body = await c.req.json();
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "Invalid JSON", code: 400 }, 400);
  }

  const parsed = z.object({ role: z.enum(["admin", "member", "viewer"]) }).safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  // Check if this is the last admin
  const [member] = await sql`SELECT role FROM users WHERE id = ${memberId} AND tenant_id = ${tenantId}`;
  if (!member) {
    return c.json({ error: "Member not found", code: 404 }, 404);
  }

  if ((member.role === "admin" || member.role === "owner") && parsed.data.role !== "admin") {
    const [adminCount] = await sql`SELECT count(*) AS c FROM users WHERE tenant_id = ${tenantId} AND (role = 'admin' OR role = 'owner')`;
    if ((adminCount?.c ?? 0) <= 1) {
      return c.json({ error: "cannot_remove_last_admin", code: 400 }, 400);
    }
  }

  await sql`UPDATE users SET role = ${parsed.data.role} WHERE id = ${memberId} AND tenant_id = ${tenantId}`;
  return c.json({ id: memberId, role: parsed.data.role });
});

// DELETE /api/tenants/members/:id
router.delete("/members/:id", authMiddleware, requireAdminOrAbove, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const memberId = c.req.param("id");
  const userId = (c as any).get("userId");

  if (memberId === userId) {
    return c.json({ error: "cannot_delete_self", code: 400 }, 400);
  }

  const [member] = await sql`SELECT role FROM users WHERE id = ${memberId} AND tenant_id = ${tenantId}`;
  if (!member) {
    return c.json({ error: "Member not found", code: 404 }, 404);
  }

  // Check if this is the last admin/owner
  if (member.role === "admin" || member.role === "owner") {
    const [adminCount] = await sql`SELECT count(*) AS c FROM users WHERE tenant_id = ${tenantId} AND (role = 'admin' OR role = 'owner')`;
    if ((adminCount?.c ?? 0) <= 1) {
      return c.json({ error: "cannot_remove_last_admin", code: 400 }, 400);
    }
  }

  await sql`DELETE FROM users WHERE id = ${memberId} AND tenant_id = ${tenantId}`;
  return c.json({ success: true, deletedId: memberId });
});

// GET /api/tenants/export — download all tenant data as JSON bundle
router.get("/export", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const userId = (c as any).get("userId");
  // Step-up auth check
  const mfaRows = await sql`SELECT enabled FROM user_mfa WHERE user_id = ${userId} AND enabled = true`;
  if (mfaRows.length > 0 && !(c as any).get("mfa_verified")) {
    return c.json({ error: "mfa_step_up_required", challenge: "mfa_verify", code: 403 }, 403);
  }
  if (!tenantId) return c.json({ error: "Missing tenantId", code: 400 }, 400);

  const tenant = await sql`SELECT * FROM tenants WHERE id = ${tenantId}`;
  const users = await sql`SELECT id, email, role, created_at FROM users WHERE tenant_id = ${tenantId}`;
  const scans = await sql`SELECT * FROM security_scans WHERE tenant_id = ${tenantId}`;
  const answers = await sql`SELECT * FROM questionnaire_answers WHERE tenant_id = ${tenantId}`;
  const tasks = await sql`SELECT * FROM compliance_tasks WHERE tenant_id = ${tenantId}`;
  const trustEvents = await sql`SELECT * FROM trust_events WHERE tenant_id = ${tenantId}`;
  const auditLogs = await sql`SELECT * FROM audit_logs WHERE tenant_id = ${tenantId}`;
  const vendors = await sql`SELECT * FROM vendors WHERE tenant_id = ${tenantId}`;
  const aiSystems = await sql`SELECT * FROM ai_systems WHERE tenant_id = ${tenantId}`;
  const shareLinks = await sql`SELECT id, label, expires_at, revoked_at, created_at FROM share_links WHERE tenant_id = ${tenantId}`;
  const risks = await sql`SELECT * FROM risks WHERE tenant_id = ${tenantId}`;
  const documentEvidence = await sql`SELECT * FROM document_evidence WHERE tenant_id = ${tenantId}`;
  const securityActions = await sql`SELECT * FROM security_actions WHERE tenant_id = ${tenantId}`;

  return c.json({
    readme: "ShieldX tenant data export.",
    exported_at: new Date().toISOString(),
    tenants: tenant,
    users,
    scans,
    questionnaire_answers: answers,
    compliance_tasks: tasks,
    trust_events: trustEvents,
    audit_logs: auditLogs,
    vendors,
    ai_systems: aiSystems,
    share_links: shareLinks,
    risks,
    document_evidence: documentEvidence,
    security_actions: securityActions,
  });
});

// POST /api/tenants/pause {months: 1..6}
router.post("/pause", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  let body: unknown;
  try { body = await c.req.json(); } catch { return c.json({ error: "Invalid JSON", code: 400 }, 400); }
  const parsed = z.object({ months: z.number().int().min(0).max(6) }).safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);

  const months = parsed.data.months;
  if (months === 0) {
    await sql`UPDATE tenants SET paused_until = NULL WHERE id = ${tenantId}`;
    return c.json({ success: true, paused_until: null });
  }
  const pausedUntil = new Date(Date.now() + months * 30 * 24 * 60 * 60 * 1000);
  await sql`UPDATE tenants SET paused_until = ${pausedUntil} WHERE id = ${tenantId}`;
  return c.json({ success: true, paused_until: pausedUntil.toISOString() });
});

// POST /api/tenants/downgrade {plan: "free"}
router.post("/downgrade", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  let body: unknown;
  try { body = await c.req.json(); } catch { return c.json({ error: "Invalid JSON", code: 400 }, 400); }
  const parsed = z.object({ plan: z.literal("free") }).safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);

  await sql`UPDATE tenants SET plan = 'free', pilot_ends_at = NULL WHERE id = ${tenantId}`;
  return c.json({ success: true, plan: "free" });
});

// POST /api/tenants/regional-pricing {country}
router.post("/regional-pricing", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  let body: unknown;
  try { body = await c.req.json(); } catch { return c.json({ error: "Invalid JSON", code: 400 }, 400); }
  const parsed = z.object({ country: z.string().length(2) }).safeParse(body);
  if (!parsed.success) return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);

  const emergingMarkets = ["KE", "NG", "ZA", "GH", "UG", "TZ", "RW"];
  const eligible = emergingMarkets.includes(parsed.data.country.toUpperCase());
  if (eligible) {
    await sql`UPDATE tenants SET regional_pricing = true WHERE id = ${tenantId}`;
  }
  return c.json({ eligible, country: parsed.data.country.toUpperCase(), discounted_plan: eligible ? "starter $99/month" : null });
});

export { router as tenantsRouter };
