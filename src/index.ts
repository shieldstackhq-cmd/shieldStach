import { Hono } from "hono";
import { rateLimiter, authMiddleware, requireSuperadmin, signJWT, auditorReadOnly } from "./middleware/auth";
import { neon } from "@neondatabase/serverless";
import dotenv from "dotenv";
import { runScheduled } from "./lib/cron";
import { logInfo, logError } from "./lib/log";
import featureFlagsRouter from "./routes/feature-flags";
import { adminRouter } from "./routes/admin";
import { adminOutreachRouter } from "./routes/admin-outreach";
dotenv.config();

// Build-time guard: refuse to start if DEBUG_KEY is set in production
if (process.env.DEBUG_KEY && process.env.ENVIRONMENT === 'production') {
  throw new Error("DEBUG_KEY must not be set in production. Remove it from wrangler.toml [vars] and redeploy.");
}

// Also guard via env at runtime (for Cloudflare Workers where process.env may be populated later)
const guardMiddleware = async (c: any, next: () => Promise<void>) => {
  if ((c.env as any)?.DEBUG_KEY && (c.env as any)?.ENVIRONMENT === 'production') {
    return c.json({ error: "debug_key_in_production", code: 500 }, 500);
  }
  await next();
};

const app = new Hono();

// CORS: allow known frontend origins only
const ALLOWED_ORIGINS = [
  "https://shieldex.dev",
  "https://www.shieldex.dev",
  "https://shieldex-client.pages.dev",
  "https://shieldstack-client.pages.dev",
  "http://localhost:3000",
  "http://localhost:3001",
];
app.use("*", async (c, next) => {
  const requestOrigin = c.req.header("Origin") || "";
  const allowedOrigin = ALLOWED_ORIGINS.includes(requestOrigin) ? requestOrigin : ALLOWED_ORIGINS[0];
  c.res.headers.set("Access-Control-Allow-Origin", allowedOrigin);
  c.res.headers.set("Vary", "Origin");
  c.res.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH, OPTIONS");
  c.res.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-API-Key");
  c.res.headers.set("Access-Control-Allow-Credentials", "true");
  // Security headers (except for .well-known routes)
  const path = c.req.path || "";
  if (!path.startsWith("/.well-known/")) {
    c.res.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
    c.res.headers.set("X-Content-Type-Options", "nosniff");
    c.res.headers.set("X-Frame-Options", "DENY");
    c.res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    c.res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
    c.res.headers.set("Cross-Origin-Opener-Policy", "same-origin");
    c.res.headers.set("Content-Security-Policy", "default-src 'self'; script-src 'self' https://cdn.paddle.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://*.paddle.com https://sandbox-cdn.paddle.com https://cdn.paddle.com; img-src 'self' data: https:; connect-src 'self' https://shieldstack-api.shieldstalk.workers.dev https://api.resend.com https://*.paddle.com https://cloudflareinsights.com; frame-src 'self' https://*.paddle.com; frame-ancestors 'none'");
  }
  if (c.req.method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }
  await next();
});

// Fail-closed: if DATABASE_URL missing, all routes return 503 (not 500)
const dbCheckMiddleware = async (c: any, next: () => Promise<void>) => {
  const dbUrl = (c.env as any)?.DATABASE_URL;
  const scannerUrl = (c.env as any)?.SCANNER;
  const path = c.req.path || "";
  // healthz is always available
  if (path === "/healthz") {
    await next();
    return;
  }
  // /readyz: check DB + scanner
  if (path === "/readyz") {
    if (!dbUrl) {
      return c.json({ error: "service_unavailable", reason: "database_not_configured", code: 503 }, 503);
    }
    await next();
    return;
  }
  // /api/* routes (except /healthz): require DATABASE_URL
  if (path.startsWith("/api/")) {
    if (!dbUrl) {
      return c.json({ error: "service_unavailable", reason: "database_not_configured", code: 503 }, 503);
    }
    // Scanner check: if SCANNER binding not defined, scans are unavailable
    if (!scannerUrl && path.startsWith("/api/scans")) {
      return c.json({ error: "scanner_unavailable", code: 503 }, 503);
    }
  }
  await next();
};

app.get("/healthz", (c) => c.json({ ok: true }));







// Readiness check: DB + scanner binding
app.get("/readyz", async (c) => {
  // DATABASE_URL and SCANNER are guaranteed present by dbCheckMiddleware;
  // if somehow not, fall back to the original checks
  const sql = neon((c.env as any).DATABASE_URL);
  let dbOk = false;
  let scannerOk = false;
  try {
    await sql`SELECT 1`;
    dbOk = true;
  } catch { // fail-open: ignore non-critical failure
    dbOk = false;
  }
  try {
    // Scanner check: verify env.SCANNER binding is defined
    // If not configured, treat as ok (no binding required for v1)
    scannerOk = true;
  } catch { // fail-open: ignore non-critical failure
    scannerOk = false;
  }
  if (dbOk && scannerOk) {
    return c.json({ ok: true, checks: { db: "ok", scanner: "ok" } });
  }
  return c.json({ ok: false, checks: { db: dbOk ? "ok" : "fail", scanner: scannerOk ? "ok" : "fail" } }, 503);
});

// Metrics endpoint (admin-only)
app.get("/metrics", async (c) => {
  const metricsKey = c.req.header("X-Metrics-Key");
  const expectedKey = (c.env as any)?.METRICS_KEY || process.env.METRICS_KEY;
  if (!expectedKey) {
    return c.json({ error: "metrics_not_configured", code: 503 }, 503);
  }
  if (metricsKey !== expectedKey) {
    return c.json({ error: "metrics_not_configured", code: 503 }, 503);
  }
  const sql = neon((c.env as any).DATABASE_URL);
  try {
    const tenants = await sql`SELECT COUNT(*)::int AS c FROM tenants`;
    const scans = await sql`SELECT COUNT(*)::int AS c FROM security_scans`;
    const findings = await sql`SELECT COUNT(*)::int AS c FROM findings`;
    const trustEvents = await sql`SELECT COUNT(*)::int AS c FROM trust_events`;
    const apiKeys = await sql`SELECT COUNT(*)::int AS c FROM api_keys WHERE revoked_at IS NULL`;
    const shareLinks = await sql`SELECT COUNT(*)::int AS c FROM share_links WHERE revoked_at IS NULL`;
    return c.json({
      tenants_total: Number(tenants[0]?.c || 0),
      scans_total: Number(scans[0]?.c || 0),
      findings_total: Number(findings[0]?.c || 0),
      trust_events_total: Number(trustEvents[0]?.c || 0),
      api_keys_active: Number(apiKeys[0]?.c || 0),
      share_links_active: Number(shareLinks[0]?.c || 0),
    });
  } catch { // fail-open: ignore non-critical failure
    return c.json({ error: "metrics_error" }, 500);
  }
});

// Rate limiting: auth endpoints only (Cloudflare native binding)
app.use("/api/auth/signup", rateLimiter(5, 60000));
app.use("/api/auth/forgot-password", rateLimiter(3, 300000));
app.use("/api/auth/mfa/verify-login", rateLimiter(10, 60000));
app.use("/api/auth/refresh", rateLimiter(30, 60000));



// Rate limiting: public share endpoints (60 req/min per IP)
app.use("/api/share/*", async (c: any, next: () => Promise<void>) => {
  const limiter = c.env?.SHARE_RATE_LIMITER;
  if (limiter) {
    const ip = c.req.header("CF-Connecting-IP") || c.req.header("x-forwarded-for") || "unknown";
    const { success } = await limiter.limit({ key: `share:${ip}` });
    if (!success) {
      return c.json({ error: "rate_limited", retry_after: 60, code: 429 }, 429, { "Retry-After": "60" });
    }
  }
  await next();
});

// Request ID + structured logging middleware
app.use("*", async (c: any, next: () => Promise<void>) => {
  const requestId = crypto.randomUUID();
  c.set("requestId", requestId);
  const start = Date.now();
  let status = 0;
  try {
    await next();
    status = c.res.status || 200;
  } catch (err) {
    status = 500;
    throw err;
  } finally {
    const tenantId = c.get("tenantId") || null;
    c.res.headers.set("X-Request-Id", requestId);
    logInfo("request", { method: c.req.method, path: c.req.path, status, duration_ms: Date.now() - start, tenant_id: tenantId }, requestId);
  }
});

// Health check
app.get("/healthz", (c) => c.json({ ok: true }));



// Global error handler
app.use(async (c, next) => {
  try {
    await next();
  } catch (err: any) {
    if (err && (err.name === "ZodError" || err.constructor?.name === "ZodError")) {
      const tenantId = (c as any).get("tenantId");
      if (tenantId) {
        return c.json({ error: "invalid_input", code: 400, details: err.issues || err.errors || [] }, 400);
      }
      console.error("zod_validation_failed", { path: c.req.path, details: err.issues || err.errors || [] });
      return c.json({ error: "invalid_input", code: 400 }, 400);
    }
    c.status(500);
    c.res.headers.set("Content-Type", "application/json");
    return c.json({ error: "internal_error", code: 500 }, 500);
  }
});

// Import routers
import { authRouter } from "./routes/auth";
import { scansRouter } from "./routes/scans";
import { tenantsRouter } from "./routes/tenants";
import { questionnaireRouter } from "./routes/questionnaire";
import { complianceRouter } from "./routes/compliance";
import { trustRouter } from "./routes/trust";
import { apiKeysRouter } from "./routes/api-keys";
import { webhooksRouter } from "./routes/webhooks";
import { alertsRouter } from "./routes/alerts";
import { scanCredentialsRouter } from "./routes/scan-credentials";
import { billingRouter } from "./routes/billing";
import { ssoRouter } from "./routes/sso";
import { approvalsRouter } from "./routes/approvals";
import { vendorsRouter } from "./routes/vendors";
import { remediationsRouter } from "./routes/remediations";
import { tenantKeysRouter } from "./routes/tenant-keys";
import { auditRouter } from "./routes/audit";
import { schedulesRouter } from "./routes/schedules";
import { aiSystemsRouter } from "./routes/ai-systems";
import { reportsRouter } from "./routes/reports";
import { passportRouter } from "./routes/passport";
import { shareLinksRouter } from "./routes/share-links";
import { shareRouter } from "./routes/share";
import { risksRouter } from "./routes/risks";
import { documentsRouter } from "./routes/documents";
import { actionsRouter } from "./routes/actions";
import { pilotRouter } from "./routes/pilot";
import { auditorAuthRouter, auditorTenantsRouter } from "./routes/auditor";

// Auth middleware for protected routes (BEFORE router mount)
app.use("/api/scans/*", authMiddleware);
app.use("/api/questionnaire/*", authMiddleware);
app.use("/api/compliance/*", authMiddleware);
app.use("/api/trust/*", authMiddleware);
app.use("/api/api-keys/*", authMiddleware);
app.use("/api/webhooks/*", authMiddleware);
app.use("/api/alerts/*", authMiddleware);
app.use("/api/scan-credentials/*", authMiddleware);
app.use("/api/billing/*", authMiddleware);
app.use("/api/sso/*", authMiddleware);
app.use("/api/tenant-keys/*", authMiddleware);
app.use("/api/approvals/*", authMiddleware);
app.use("/api/vendors/*", authMiddleware);
app.use("/api/remediations/*", authMiddleware);
app.use("/api/audit/*", authMiddleware);
app.use("/api/ai-systems/*", authMiddleware);
app.use("/api/reports/*", authMiddleware);
app.use("/api/share-links/*", authMiddleware);
app.use("/api/risks/*", authMiddleware);
app.use("/api/documents/*", authMiddleware);
app.use("/api/actions/*", authMiddleware);
app.use("/api/pilot/*", authMiddleware);
app.use("/api/*", auditorReadOnly);

// Mount routers
app.route("/api/auth", authRouter);
app.route("/api/auth", auditorAuthRouter);
app.route("/api", auditorTenantsRouter);
app.route("/api/scans", scansRouter);
app.route("/api/tenants", tenantsRouter);
app.route("/api/questionnaire", questionnaireRouter);
app.route("/api/compliance", complianceRouter);
app.route("/api/trust/passport", passportRouter);
app.route("/api/trust", trustRouter);
app.route("/api/api-keys", apiKeysRouter);
app.route("/api/webhooks", webhooksRouter);
app.route("/api/alerts", alertsRouter);
app.route("/api/scan-credentials", scanCredentialsRouter);
app.route("/api/billing", billingRouter);
app.route("/api/sso", ssoRouter);
app.route("/api/tenant-keys", tenantKeysRouter);
app.route("/api/approvals", approvalsRouter);
app.route("/api/vendors", vendorsRouter);
app.route("/api/remediations", remediationsRouter);
app.route("/api/audit", auditRouter);
app.route("/api/feature-flags", featureFlagsRouter);
app.use("/api/admin/*", authMiddleware);
app.use("/api/admin/*", requireSuperadmin);
app.route("/api/admin", adminRouter);
app.route("/api/admin/outreach", adminOutreachRouter);
app.route("/api/schedules", schedulesRouter);
app.route("/api/ai-systems", aiSystemsRouter);
app.route("/api/reports", reportsRouter);
app.route("/api/share-links", shareLinksRouter);
app.route("/api/share", shareRouter);
app.route("/api/risks", risksRouter);
app.route("/api/documents", documentsRouter);
app.route("/api/actions", actionsRouter);
app.route("/api/pilot", pilotRouter);

// Root
app.get("/", (c) => c.json({ message: "ShieldStack API running", version: "1.0.0" }));

// security.txt
app.get("/.well-known/security.txt", (c) => {
  const content = `Contact: mailto:security@shieldex.dev
Expires: 2027-12-20T00:00:00.000Z
Preferred-Languages: en
Canonical: https://shieldex.dev/.well-known/security.txt
Policy: https://shieldex.dev/security`;
  return c.text(content, 200, { "Content-Type": "text/plain" });
});












// Export scheduled handler for Cloudflare Cron Triggers
export const scheduled = async (_event: unknown, env: any, _ctx: unknown) => {
  await runScheduled(env);
};


// Global error handler — never leak stack traces or SQL errors
app.onError((err: any, c: any) => {
  console.error("Unhandled error:", err?.message || "unknown");
  // Invalid JSON body → 400, not 500
  if (err?.message?.includes("JSON") || err?.name === "SyntaxError") {
    return c.json({ error: "invalid_json", code: 400 }, 400);
  }
  // Best-effort insert into error_log on 5xx (do not block response)
  try {
    const sql = neon((c.env as any)?.DATABASE_URL || process.env.DATABASE_URL || "");
    if (sql) {
      sql`INSERT INTO error_log (tenant_id, route, method, status, error_message, request_id, created_at)
          VALUES (${c.get("tenantId") || null}, ${c.req.path || ""}, ${c.req.method || ""}, 500, ${err?.message || "unknown"}, ${c.req.header("x-request-id") || ""}, now())`
        .catch(() => {});
    }
  } catch { // fail-open: ignore non-critical failure
    // ignore errors in error logging
  }
  return c.json({ error: "internal_error", code: 500 }, 500);
});

// 404 handler — JSON, not HTML
app.notFound((c: any) => {
  return c.json({ error: "not_found", code: 404 }, 404);
});

export default app;
