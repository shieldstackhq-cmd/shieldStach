import { Hono } from "hono";
import { cors } from "hono/cors";
import { rateLimiter } from "./middleware/rateLimit";
import { verifyAuth } from "./middleware/auth";

const app = new Hono();

// Build-time guard: refuse to start if DEBUG_KEY is set in production
if (process.env.DEBUG_KEY && process.env.ENVIRONMENT === 'production') {
  throw new Error("DEBUG_KEY must not be set in production. Remove it from wrangler.toml [vars] and redeploy.");
}

const ALLOWED_ORIGINS = [
  "https://shieldex.dev",
  "https://www.shieldex.dev",
  "https://shieldex-client.pages.dev",
  "https://ae782180.shieldex-client.pages.dev",
  "https://shieldstack-client.pages.dev",
  "http://localhost:3000",
  "http://localhost:3001",
];

// Security headers middleware (OWASP Top 10)
app.use("*", async (c, next) => {
  c.res.headers.set("X-Content-Type-Options", "nosniff");
  c.res.headers.set("X-Frame-Options", "DENY");
  c.res.headers.set("X-XSS-Protection", "1; mode=block");
  c.res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  c.res.headers.set("Content-Security-Policy", "default-src 'self'");
  await next();
});

// CORS middleware - exact origin only
app.use("/api/*", cors({
  origin: (origin) => ALLOWED_ORIGINS.includes(origin) ? origin : null,
  allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowHeaders: ["Content-Type", "Authorization", "X-API-Key"],
  credentials: true,
}));

// Rate limiting on auth endpoints (must be before route mount)
app.use("/api/auth/login", rateLimiter);
app.use("/api/auth/signup", rateLimiter);

// Auth middleware for protected routes
app.use("/api/scans/*", verifyAuth);
app.use("/api/questionnaire/*", verifyAuth);
app.use("/api/compliance/*", verifyAuth);
app.use("/api/tenants/*", verifyAuth);
app.use("/api/alerts/*", verifyAuth);
app.use("/api/scan-credentials/*", verifyAuth);
app.use("/api/billing/*", verifyAuth);
app.use("/api/sso/*", verifyAuth);
app.use("/api/tenant-keys/*", verifyAuth);
app.use("/api/audit/*", verifyAuth);

// Health check
app.get("/healthz", (c) => c.json({ ok: true }));

// Debug scanner binding
app.get("/debug/scanner", async (c) => {
  try {
    const res = await (c.env as any).SCANNER.fetch(new Request("https://scanner/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target_url: "https://example.com" }),
    }));
    const data = await res.text();
    return c.json({ status: res.status, body: data });
  } catch (err: any) {
    return c.json({ error: err.message || String(err), stack: err.stack });
  }
});

// Import routers
import { authRouter } from "./routes/auth";
import { tenantsRouter } from "./routes/tenants";
import { scansRouter } from "./routes/scans";
import { questionnaireRouter } from "./routes/questionnaire";
import { complianceRouter } from "./routes/compliance";
import { apiKeysRouter } from "./routes/api-keys";
import { webhooksRouter } from "./routes/webhooks";
import { alertsRouter } from "./routes/alerts";
import { scanCredentialsRouter } from "./routes/scan-credentials";
import { billingRouter } from "./routes/billing";
import { ssoRouter } from "./routes/sso";
import { tenantKeysRouter } from "./routes/tenant-keys";
import { auditRouter } from "./routes/audit";

// Mount routers
app.route("/api/auth", authRouter);
app.route("/api/tenants", tenantsRouter);
app.route("/api/scans", scansRouter);
app.route("/api/questionnaire", questionnaireRouter);
app.route("/api/compliance", complianceRouter);
app.route("/api/api-keys", apiKeysRouter);
app.route("/api/webhooks", webhooksRouter);
app.route("/api/alerts", alertsRouter);
app.route("/api/scan-credentials", scanCredentialsRouter);
app.route("/api/billing", billingRouter);
app.route("/api/sso", ssoRouter);
app.route("/api/tenant-keys", tenantKeysRouter);
app.route("/api/audit", auditRouter);

// Root
app.get("/", (c) => c.json({ message: "ShieldStack API running", version: "1.0.0" }));

export { app };

// Cloudflare Workers default export
export default {
  fetch: app.fetch,
};