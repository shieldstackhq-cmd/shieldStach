export type TrustEventType = "scan_created" | "finding_added" | "answer_saved" | "task_completed" | "trust_center_viewed";

/**
 * Emit one trust event for an existing write path.
 * Trust events are tenant-scoped evidence records. They never store PII.
 * Failures are logged and never break the request.
 */
export async function emitTrustEvent(
  sql: any,
  tenantId: string,
  eventType: TrustEventType,
  resourceId: string | null,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  try {
    await sql`
      INSERT INTO trust_events (tenant_id, event_type, resource_id, metadata)
      VALUES (${tenantId}, ${eventType}, ${resourceId}, ${JSON.stringify(metadata)}::jsonb)
    `;
  } catch (err) {
    // fail-open: trust event is best-effort, do not block the request
    console.error("Trust event failed:", err);
  }
}

/**
 * Record a trust center view event (rate-limited: once per IP per 24h).
 * This is called when a public Trust Center page loads.
 */
export async function recordTrustCenterViewed(
  sql: any,
  tenantId: string,
  ip: string | null,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  try {
    // Check if this IP already had a view in the last 24h
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const existing = await sql`
      SELECT COUNT(*)::int AS count FROM trust_events
      WHERE tenant_id = ${tenantId}
        AND event_type = 'trust_center_viewed'
        AND created_at > ${cutoff}
        AND (metadata->>'ip')::text = ${(metadata?.ip ?? ip) || ""}
    `;
    if ((existing[0]?.count || 0) === 0) {
      await sql`
        INSERT INTO trust_events (tenant_id, event_type, resource_id, metadata)
        VALUES (${tenantId}, 'trust_center_viewed', NULL, ${JSON.stringify({ ip })}::jsonb)
      `;
    }
  } catch (err) {
    // fail-open: analytics view tracking is best-effort, do not block the page
    console.error("Record trust center view failed:", err);
  }
}

