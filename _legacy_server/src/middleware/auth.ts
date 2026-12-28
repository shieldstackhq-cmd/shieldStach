import { Hono } from "hono";
import jwt from "jsonwebtoken";
import { neon } from "@neondatabase/serverless";
import crypto from "crypto";

export const verifyAuth = async (c: any, next: () => Promise<void>) => {
  const authHeader = c.req.header("authorization") || "";
  const token = authHeader.replace("Bearer ", "");
  const apiKey = c.req.header("x-api-key");

  // Try JWT first
  if (token) {
    try {
      const payload: any = jwt.verify(token, c.env.JWT_SECRET);
      c.set("tenantId", payload.tenantId);
      c.set("userId", payload.userId);
      c.set("role", payload.role);
      await next();
      return;
    } catch {
      // JWT invalid, try API key below
    }
  }

  // Try API key
  if (apiKey) {
    const sql = neon((c.env as any).DATABASE_URL);
    const [key] = await sql`SELECT * FROM api_keys WHERE key_hash = SHA256(${apiKey}) AND revoked_at IS NULL LIMIT 1`;
    if (key) {
      c.set("tenantId", key.tenant_id);
      c.set("userId", key.id);
      c.set("role", 'member');
      c.set("scopes", key.scopes || []);
      await next();
      return;
    }
    return c.json({ error: "Invalid API key" }, 401);
  }

  return c.json({ error: "Missing token or API key" }, 401);
};

// Rate limiter middleware
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

export const rateLimiter = (maxRequests: number, windowMs: number) => {
  return async (c: any, next: () => Promise<void>) => {
    const ip = c.req.header("cf-connecting-ip") || c.req.header("x-forwarded-for") || "unknown";
    const now = Date.now();
    const record = rateLimitStore.get(ip);

    if (!record || now > record.resetAt) {
      rateLimitStore.set(ip, { count: 1, resetAt: now + windowMs });
      await next();
      return;
    }

    if (record.count >= maxRequests) {
      return c.json({ error: "Too many requests" }, 429);
    }

    record.count++;
    await next();
  };
};

// Scope enforcement helper
export const requireScope = (scope: string) => {
  return async (c: any, next: () => Promise<void>) => {
    const scopes = c.get("scopes") as string[] | undefined;
    if (scopes && scopes.length > 0 && !scopes.includes(scope)) {
      return c.json({ error: "insufficient_scope" }, 403);
    }
    await next();
  };
};