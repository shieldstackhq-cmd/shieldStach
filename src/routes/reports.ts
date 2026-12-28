// AI report generation, list, and detail routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware } from "../middleware/auth";
import { z } from "zod";
import { generateAI } from "../lib/ai-provider";
import type { AIMessage } from "../lib/ai-provider";
import { internal } from "../lib/errors";

// Report creation body schema
const generateBodySchema = z.object({
  scan_id: z.string().uuid(),
  report_type: z.enum(["scan_summary", "executive_summary", "remediation_plan"]).default("scan_summary"),
});

// Report listing query schema
const listQuerySchema = z.object({
  limit: z.coerce.number().default(20).optional(),
});

// Report body schemas for copy/download buttons
const reportIdSchema = z.object({ id: z.string().uuid() });

const router = new Hono();

// Ensure ai_reports table exists
async function ensureReportsTable(sql: any) {
  try {
    await sql`CREATE TABLE IF NOT EXISTS ai_reports (
      id uuid primary key default gen_random_uuid(),
      tenant_id uuid not null references tenants(id) on delete cascade,
      scan_id uuid references security_scans(id) on delete set null,
      report_type text not null default 'scan_summary',
      prompt text not null,
      response text,
      model text,
      provider text,
      status text not null default 'pending',
      error text,
      created_at timestamptz default now(),
      completed_at timestamptz
    )`;
    await sql`CREATE INDEX IF NOT EXISTS idx_ai_reports_tenant ON ai_reports(tenant_id, created_at DESC)`;
  } catch (e) {
    // Table may already exist; ignore
    console.error("ensureReportsTable error:", e);
  }
}

// Generate AI summary for a scan
router.post("/generate", authMiddleware, async (c) => {
  try {
  const tenantId = (c as any).get("tenantId");
  const sql = neon((c.env as any).DATABASE_URL);
  // Ensure ai_reports table exists before any queries
  await ensureReportsTable(sql);
  const body = await c.req.json();

  const parsed = generateBodySchema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: "Invalid input", code: 400, details: parsed.error.flatten() }, 400);
  }

  const { scan_id, report_type } = parsed.data;

  // Verify scan belongs to tenant
  const scanRows = await sql`SELECT * FROM security_scans WHERE id = ${scan_id} AND tenant_id = ${tenantId} LIMIT 1`;
  if (scanRows.length === 0) return c.json({ error: "Scan not found", code: 404 }, 404);
  const scan = scanRows[0];

  let findings: any[];
  try {
    findings = typeof scan.findings === "string" ? JSON.parse(scan.findings) : (scan.findings || []);
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "Failed to parse scan findings", code: 500 }, 500);
  }

  // Count generations in last hour for rate limit (5/hour per tenant)
  const now = new Date();
  const hourAgo = new Date(Date.now() - 3600000);
  const [countRows] = await sql`SELECT COUNT(*)::int AS c FROM ai_reports WHERE tenant_id = ${tenantId} AND created_at >= ${hourAgo}`;
  const currentCount = Number(countRows?.c || 0);
  if (currentCount >= 5) {
    const [oldest] = await sql`SELECT created_at FROM ai_reports WHERE tenant_id = ${tenantId} AND created_at >= ${hourAgo} ORDER BY created_at ASC LIMIT 1`;
    const oldestMs = oldest?.created_at ? new Date(oldest.created_at).getTime() : 0;
    const retryAfterSec = Math.max(1, Math.ceil((oldestMs + 3600000 - Date.now()) / 1000));
    return c.json({ error: "rate_limited", retry_after_seconds: retryAfterSec, code: 429 }, 429, { "Retry-After": String(retryAfterSec) });
  }

  // Sort findings: confirmed first, then candidates
  const confirmed = findings.filter((f: any) => f.confirmed === true);
  const candidates = findings.filter((f: any) => f.confirmed !== true);
  const sortedFindings = [...confirmed, ...candidates];

  // Build system prompt
  const systemPrompt = "You are a security report writer for ShieldX. You summarize OWASP scan findings for a small SaaS team. Be concise, factual, and actionable. Do not invent findings. Only reference the findings provided. For each finding, state: the OWASP category, severity, endpoint, evidence, and the fix suggestion. End with a one-paragraph 'what to do next' section that names the single highest-severity confirmed finding. Do not claim the scan is a penetration test. Do not claim ShieldX certifies compliance.";

  // Build user prompt
  const findingLines = sortedFindings.map((f: any) => {
    const sev = f.severity || "unknown";
    const owasp = f.owasp_category || "A??"; // default owasp category
    const ep = f.endpoint || "N/A";
    const ev = f.evidence || "";
    const fix = f.fix_suggestion || f.fixSuggestion || "No fix suggestion available";
    return `- Category: ${owasp}, Severity: ${sev}, Endpoint: ${ep}, Evidence: ${ev}, Fix: ${fix}`;
  }).join("\n");

  const highestConfirmed = confirmed.length > 0 ? confirmed[0] : null;
  const whatToDoNext = highestConfirmed
    ? `The highest-severity confirmed finding is ${highestConfirmed.owasp_category || "??"} at severity ${highestConfirmed.severity || "?"} on endpoint ${highestConfirmed.endpoint || "?"}. Address this finding first before reviewing others.`
    : "There are no confirmed findings in this scan. Review all candidate findings for potential issues.";

  const userPrompt = `Scan target: ${scan.targetUrl}\n\nFindings (confirmed first, then candidates):\n${findingLines}\n\nWhat to do next: ${whatToDoNext}`;

  // Insert report row with status pending
  const [reportRow] = await sql`INSERT INTO ai_reports (tenant_id, scan_id, report_type, prompt, status) VALUES (${String(tenantId)}, ${String(scan_id)}, ${String(report_type)}, ${String(systemPrompt + "\n\n" + userPrompt)}, 'pending') RETURNING id`;
  const reportId = String(reportRow.id);

  try {
    // Call AI provider
    const messages: AIMessage[] = [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ];
    const aiResult = await generateAI((c.env as any), messages);

    // Insert report row with status complete
    const [completedRow] = await sql`
      UPDATE ai_reports
      SET status = 'completed',
          response = ${aiResult.text},
          model = ${aiResult.model},
          provider = ${aiResult.provider},
          completed_at = now()
      WHERE id = ${reportId}
      RETURNING *
    `;

    return c.json({ id: completedRow.id, status: completedRow.status, response: completedRow.response, model: completedRow.model, provider: completedRow.provider });
  } catch (e: any) {
    // Insert report row with status failed
    const errorDetail = String(e?.message || e);
    // Check for FREE_LIMIT
    const isFreeLimit = errorDetail.includes("FREE_LIMIT") || errorDetail.includes("free_limit") || errorDetail.includes("rate limited");
    const noOpenRouterKey = !(c.env as any)?.OPENROUTER_API_KEY;
    await sql`
      UPDATE ai_reports
      SET status = 'failed',
          error = ${errorDetail}
      WHERE id = ${reportId}
    `;
    // If OpenRouter key not set and Pollinations is rate-limited → 503
    if (noOpenRouterKey && isFreeLimit) {
      console.error("reports_ai_provider_unavailable", errorDetail);
      return c.json({ error: "ai_provider_unavailable", code: 503 }, 503);
    }
    // Provider 402 FREE_LIMIT → 402; other errors → 502
    if (isFreeLimit) {
      console.error("reports_free_limit", errorDetail);
      return c.json({ error: "FREE_LIMIT", code: 402 }, 402);
    }
    console.error("reports_ai_provider_unavailable", errorDetail);
    return c.json({ error: "ai_provider_unavailable", code: 502 }, 502);
  }
  } catch (outerErr: any) {
    return internal(c, outerErr);
  }
});

// List reports for tenant (newest first)
router.get("/", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const sql = neon((c.env as any).DATABASE_URL);
  await ensureReportsTable(sql);
  const limit = Number((c.req.query("limit") as string) || "20");
  const rows = await sql`
    SELECT id, tenant_id, scan_id, report_type, status, model, provider, error, created_at, completed_at
    FROM ai_reports
    WHERE tenant_id = ${tenantId}
    ORDER BY created_at DESC
    LIMIT ${limit}
  `;
  return c.json(rows);
});

// Get single report
router.get("/:id", authMiddleware, async (c) => {
  const tenantId = (c as any).get("tenantId");
  const sql = neon((c.env as any).DATABASE_URL);
  await ensureReportsTable(sql);
  const id = c.req.param("id");
  const [row] = await sql`
    SELECT id, tenant_id, scan_id, report_type, status, model, provider, error, created_at, completed_at
    FROM ai_reports
    WHERE id = ${id} AND tenant_id = ${tenantId}
    LIMIT 1
  `;
  if (!row) return c.json({ error: "Report not found", code: 404 }, 404);
  return c.json(row);
});

export { router as reportsRouter };
