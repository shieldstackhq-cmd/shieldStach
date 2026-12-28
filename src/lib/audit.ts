export async function auditLog(
  sql: any,
  action: string,
  userId: string | null,
  tenantId: string | null,
  details: any = {},
  resourceType: string = "auth"
): Promise<void> {
  try {
    await sql`INSERT INTO audit_logs (action, resource_type, user_id, tenant_id, created_at) VALUES (${action}, ${resourceType}, ${userId}, ${tenantId}, now())`;
  } catch (e) {
    // fail-open: audit logging must not break the request
    console.error("Audit log error:", e);
  }
}
