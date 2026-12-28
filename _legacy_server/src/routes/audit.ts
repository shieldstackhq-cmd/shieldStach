import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { verifyAuth } from "../middleware/auth";

const router = new Hono();

// GET /api/audit/export?format=csv&from=&to=
router.get("/export", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const format = c.req.query("format") || "csv";
  const from = c.req.query("from") || "";
  const to = c.req.query("to") || "";

  // Default to last 30 days if from/to are unset
  let fromDate = from;
  let toDate = to;
  if (!fromDate) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - 30);
    fromDate = d.toISOString().split("T")[0];
  }
  if (!toDate) {
    const d = new Date();
    toDate = d.toISOString().split("T")[0];
  }

  if (format === "csv") {
    const logs = await sql`SELECT created_at, action, resource_type, resource_id FROM audit_logs WHERE tenant_id = ${tenantId} AND created_at >= ${fromDate} AND created_at <= ${toDate}`;
    const events = await sql`SELECT created_at, event_type, resource_id, metadata FROM trust_events WHERE tenant_id = ${tenantId} AND created_at >= ${fromDate} AND created_at <= ${toDate}`;
    const rows = [
      ...logs.map((r: any) => [
        String(r.created_at),
        r.resource_type || "",
        r.action || "",
        r.resource_id || "",
        "{}",
      ]),
      ...events.map((r: any) => [
        String(r.created_at),
        "trust_event",
        r.event_type || "",
        r.resource_id || "",
        JSON.stringify(r.metadata || {}),
      ]),
    ];
    const header = ["timestamp", "source", "event_type", "resource_id", "metadata"];
    const csv = [header, ...rows].map((r: string[]) => r.join(",")).join("\n");
    return new Response(csv, { headers: { "Content-Type": "text/csv", "Content-Disposition": 'attachment; filename="shieldx-audit-export.csv"' } });
  }

  if (format === "pdf") {
    return c.json({ error: "pdf_not_implemented" }, 501);
  }

  return c.json({ error: "unsupported_format" }, 400);
});

export { router as auditRouter };
