// Approval request create, list, approve, and reject routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware, requireRole } from "../middleware/auth";
import { z } from "zod";

const router = new Hono();

const approvalSchema = z.object({
  action_type: z.enum(["enable_auto_fix", "invite_admin", "connect_sso", "change_plan"]),
  payload: z.object({
    plan: z.enum(["free", "starter", "growth", "enterprise"]).optional(),
  }).optional(),
}).strict();

// POST /api/approvals - Create approval request
router.post("/", authMiddleware, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const userId = (c as any).get("userId");

  let body: unknown;
  try {
    body = await c.req.json();
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "Invalid JSON", code: 400 }, 400);
  }

  const parsed = approvalSchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  const { action_type, payload } = parsed.data;

  // Single-admin tenants auto-approve
  const [tenant] = await sql`SELECT plan, id FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  const [adminCount] = await sql`
    SELECT count(*) AS c FROM users WHERE tenant_id = ${tenantId} AND role = 'admin'
  `;
  const isSingleAdmin = (adminCount?.c ?? 0) <= 1 && tenant?.plan !== "free";

  const status = isSingleAdmin ? "approved" : "pending";

  await sql`
    INSERT INTO approvals (tenant_id, action_type, payload, requested_by, status, created_at)
    VALUES (${tenantId}, ${action_type}, ${JSON.stringify(payload || {})}, ${userId}, ${status}, now())
  `;

  return c.json({ status, action_type, auto_approved: isSingleAdmin });
});

// GET /api/approvals - List approvals with optional status filter
router.get("/", authMiddleware, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const status = c.req.query("status");

  let rows;
  if (status) {
    rows = await sql`SELECT * FROM approvals WHERE tenant_id = ${tenantId} AND status = ${status} ORDER BY created_at DESC`;
  } else {
    rows = await sql`SELECT * FROM approvals WHERE tenant_id = ${tenantId} ORDER BY created_at DESC`;
  }
  return c.json(rows);
});

// POST /api/approvals/:id/approve - Approve an approval request
router.post("/:id/approve", authMiddleware, requireRole("admin"), async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const callerTenantId = (c as any).get("tenantId");
  const approvalId = c.req.param("id");
  const userId = (c as any).get("userId");
  const isSuper = (c as any).get("is_superadmin") === true;

  // Look up the approval (superadmin can act across tenants)
  const [approval] = isSuper
    ? await sql`SELECT * FROM approvals WHERE id = ${approvalId} LIMIT 1`
    : await sql`SELECT * FROM approvals WHERE id = ${approvalId} AND tenant_id = ${callerTenantId} LIMIT 1`;
  if (!approval) {
    return c.json({ error: "approval_not_found", code: 404 }, 404);
  }

  await sql`
    UPDATE approvals SET status = 'approved', decided_by = ${userId}, decided_at = now()
    WHERE id = ${approvalId}
  `;

  // Apply the approved action (e.g. plan change)
  try {
    if (approval.action_type === "change_plan" && approval.payload?.plan) {
      await sql`UPDATE tenants SET plan = ${approval.payload.plan} WHERE id = ${approval.tenant_id}`;
    }
  } catch (e) {
    console.error("approval apply error:", e);
  }

  // Audit log for superadmin actions
  if (isSuper) {
    try {
      await sql`
        INSERT INTO admin_audit_log (admin_user_id, action, target_type, target_id, metadata, created_at)
        VALUES (${userId}, 'approval_approved', 'approval', ${approvalId}, ${JSON.stringify({ action_type: approval.action_type, tenant_id: approval.tenant_id })}, now())
      `;
    } catch (e) {
      console.error("audit error:", e);
    }
  }

  return c.json({ status: "approved" });
});

// POST /api/approvals/:id/reject - Reject an approval request
router.post("/:id/reject", authMiddleware, requireRole("admin"), async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const callerTenantId = (c as any).get("tenantId");
  const approvalId = c.req.param("id");
  const userId = (c as any).get("userId");
  const isSuper = (c as any).get("is_superadmin") === true;

  const [approval] = isSuper
    ? await sql`SELECT * FROM approvals WHERE id = ${approvalId} LIMIT 1`
    : await sql`SELECT * FROM approvals WHERE id = ${approvalId} AND tenant_id = ${callerTenantId} LIMIT 1`;
  if (!approval) {
    return c.json({ error: "approval_not_found", code: 404 }, 404);
  }

  await sql`
    UPDATE approvals SET status = 'rejected', decided_by = ${userId}, decided_at = now()
    WHERE id = ${approvalId}
  `;

  if (isSuper) {
    try {
      await sql`
        INSERT INTO admin_audit_log (admin_user_id, action, target_type, target_id, metadata, created_at)
        VALUES (${userId}, 'approval_rejected', 'approval', ${approvalId}, ${JSON.stringify({ action_type: approval.action_type, tenant_id: approval.tenant_id })}, now())
      `;
    } catch (e) {
      console.error("audit error:", e);
    }
  }

  return c.json({ status: "rejected" });
});

export { router as approvalsRouter };
