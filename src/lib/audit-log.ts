import { sql } from "./db";

export type AuditAction = "auth.signup" | "auth.login" | "auth.logout" | "scan.created" | "scan.completed" | "questionnaire.answered" | "compliance.task.created" | "compliance.task.updated";

export async function logAudit(
  tenantId: string,
  userId: string | null,
  action: AuditAction,
  resourceType: string,
  resourceId: string | null,
  ip: string | null,
  userAgent: string | null
): Promise<void> {
  try {
    await sql`
      INSERT INTO audit_logs (tenant_id, user_id, action, resource_type, resource_id, ip, user_agent)
      VALUES (${tenantId}, ${userId}, ${action}, ${resourceType}, ${resourceId}, ${ip}, ${userAgent})
    `;
  } catch (err) {
    // fail-open: Audit logging should not break the request
    console.error("Audit log failed:", err);
  }
}
