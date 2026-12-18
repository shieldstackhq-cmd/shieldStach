import { Hono } from "hono";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import dotenv from "dotenv";
import { rateLimiter } from "./middleware/auth";

dotenv.config();

const app = new Hono();

// Security headers middleware (OWASP Top 10)
app.use("*", async (c, next) => {
  c.res.headers.set("X-Content-Type-Options", "nosniff");
  c.res.headers.set("X-Frame-Options", "DENY");
  c.res.headers.set("X-XSS-Protection", "1; mode=block");
  c.res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  c.res.headers.set("Content-Security-Policy", "default-src 'self'");
  await next();
});

// CORS middleware
app.use("*", async (c, next) => {
  c.res.headers.set("Access-Control-Allow-Origin", "*");
  c.res.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH, OPTIONS");
  c.res.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (c.req.method === "OPTIONS") {
    return new Response(null, { status: 204 });
  }
  await next();
});

// Rate limiting (OWASP Top 10)
app.use("*", rateLimiter(100, 60000));

// Health check
app.get("/healthz", (c) => c.json({ ok: true }));

// Import routers
import { authRouter } from "./routes/auth";
import { tenantsRouter } from "./routes/tenants";
import { scansRouter } from "./routes/scans";

// Mount routers
app.route("/api/auth", authRouter);
app.route("/api/tenants", tenantsRouter);
app.route("/api/scans", scansRouter);

// Root
app.get("/", (c) => c.json({ message: "ShieldStack API running", version: "1.0.0" }));

export { app };
