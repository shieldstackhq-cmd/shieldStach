import { jwtVerify, SignJWT } from "jose";
import { neon } from "@neondatabase/serverless";
import dotenv from "dotenv";

dotenv.config();

// Explicitly pin algorithm to HS256 — prevents alg:none attacks
const secret = new TextEncoder().encode(process.env.JWT_SECRET || "change-me-really");

// Revoked tokens store (in-memory; in production use Redis or DB)
const revokedTokens = new Set<string>();

const AUDITOR_GET_ALLOWLIST: RegExp[] = [
  /^\/api\/tenants\/me$/,
  /^\/api\/auth\/me$/,
  /^\/api\/compliance\/(tasks|coverage|report)$/,
  /^\/api\/questionnaire\/reviews$/,
  /^\/api\/questionnaire\/reviews\/export$/,
  /^\/api\/scans(\/[^/]+)?$/,
  /^\/api\/trust\/(events|graph|graph\/impact|graph\/timeline|score|score\/explain)$/,
  /^\/api\/audit\/export$/,
  /^\/api\/documents(\/[^/]+)?$/,
  /^\/api\/vendors(\/[^/]+)?(\/report)?$/,
  /^\/api\/ai-systems(\/(agents|risk-summary))?$/,
];

function isAuditorAllowedGet(path: string): boolean {
  return AUDITOR_GET_ALLOWLIST.some((re) => re.test(path));
}

function isAuditorAllowedWrite(method: string, path: string): boolean {
  if (method === "POST" && (path === "/api/auth/logout" || path === "/api/auth/change-password")) return true;
  if (method === "DELETE" && /^\/api\/auth\/sessions\/[^/]+$/.test(path)) return true;
  return false;
}

// Single middleware enforcing auditor read-only access.
export const auditorReadOnly = async (c: import("hono").Context, next: () => Promise<void>): Promise<Response | void> => {
  if (c.get("role") !== "auditor") {
    await next();
    return;
  }
  const method = (c.req.method || "GET").toUpperCase();
  const path = c.req.path || "";
  if (method === "GET" || method === "HEAD") {
    if (!isAuditorAllowedGet(path)) {
      return c.json({ error: "auditor_read_only", code: 403 }, 403);
    }
    await next();
    return;
  }
  if (isAuditorAllowedWrite(method, path)) {
    await next();
    return;
  }
  return c.json({ error: "auditor_read_only", code: 403 }, 403);
};

export const authMiddleware = async (c: import("hono").Context, next: () => Promise<void>): Promise<Response | void> => {
  const path = c.req.path || "";
  // Public trust endpoints do not require auth
  if (path.startsWith("/api/trust/public/") || path.startsWith("/api/trust/badge/") || path.startsWith("/api/trust/passport/")) {
    await next();
    return;
  }
  // Paddle webhook uses signature auth, not JWT — exempt from JWT auth
  if (path === "/api/billing/webhook") {
    await next();
    return;
  }
  const authHeader = c.req.header("authorization") || "";
  const token = authHeader.replace("Bearer ", "");
  const apiKey = c.req.header("x-api-key");

  // Try JWT first
  if (token) {
    try {
      const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
      if (payload.jti && revokedTokens.has(payload.jti)) {
        return c.json({ error: "Token revoked", code: 401 }, 401);
      }
      if (payload.role === "auditor") {
        try {
          const sql = neon((c.env as { DATABASE_URL?: string })?.DATABASE_URL || process.env.DATABASE_URL || "");
          const [row] = await sql`SELECT role, auditor_expires_at FROM users WHERE id = ${payload.userId} LIMIT 1`;
          if (
            !row ||
            row.role !== "auditor" ||
            !row.auditor_expires_at ||
            new Date(row.auditor_expires_at).getTime() <= Date.now()
          ) {
            return c.json({ error: "auditor_access_expired", code: 401 }, 401);
          }
          c.set("auditor_expires_at", new Date(row.auditor_expires_at).toISOString());
        } catch {
          // fail-closed: if auditor expiry cannot be verified, deny access
          return c.json({ error: "auditor_access_expired", code: 401 }, 401);
        }
      }
      c.set("tenantId", payload.tenantId);
      c.set("userId", payload.userId);
      c.set("role", payload.role);
      c.set("is_superadmin", payload.is_superadmin || false);
      c.set("mfa_verified", payload.mfa_verified || false);
      // JWT auth has full scopes; auditor read-only is enforced by auditorReadOnly
      c.set("scopes", ["scans:read", "scans:write", "questionnaire:read", "questionnaire:write", "trust:read", "trust:write", "admin"]);
      const result = await auditorReadOnly(c, next);
      if (result) return result;
      return;
    } catch { // fail-open: ignore non-critical failure
      // JWT invalid, try API key below
    }
  }

  // Try API key
  if (apiKey) {
    try {
      const sql = neon((c.env as { DATABASE_URL: string }).DATABASE_URL);
      const keyHash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(apiKey))
        .then(buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join(''));
      const [key] = await sql`SELECT * FROM api_keys WHERE key_hash = ${keyHash} AND revoked_at IS NULL LIMIT 1`;
      if (key) {
        c.set("tenantId", key.tenant_id);
        c.set("userId", key.id);
        c.set("role", "member");
        c.set("scopes", key.scopes || []);
        const result = await auditorReadOnly(c, next);
        if (result) return result;
        return;
      }
      return c.json({ error: "Invalid API key", code: 401 }, 401);
    } catch { // fail-open: ignore non-critical failure
      return c.json({ error: "Invalid API key", code: 401 }, 401);
    }
  }

  return c.json({ error: "Missing token or API key", code: 401 }, 401);
};

// Scope-check helper: returns 403 if the required scope is missing
export const requireScope = (scope: string) => {
  return async (c: import("hono").Context, next: () => Promise<void>) => {
    const scopes = c.get("scopes") || [];
    if (!scopes.includes(scope)) {
      return c.json({ error: "scope_insufficient", code: 403 }, 403);
    }
    await next();
  };
};

// Rate limiter middleware — uses Cloudflare native binding when available
export const rateLimiter = (maxRequests: number, windowMs: number) => {
  return async (c: import("hono").Context, next: () => Promise<void>) => {
    const limiter = c.env?.AUTH_RATE_LIMITER;
    if (!limiter) {
      await next();
      return;
    }
    const ip = c.req.header("cf-connecting-ip") || c.req.header("x-forwarded-for") || "unknown";
    const path = c.req.path || "";
    const { success } = await limiter.limit({ key: `auth:${path}:${ip}` });
    if (!success) {
      return c.json({ error: "rate_limited", retry_after: 60, code: 429 }, 429, { "Retry-After": "60" });
    }
    await next();
  };
};

// Sign JWT with jti claim for revocation support
export const signJWT = async (payload: { userId: string; tenantId: string; role: string; is_superadmin?: boolean; mfa_verified?: boolean; mfa_pending?: boolean; refresh?: boolean }, expiresIn?: string) => {
  const jti = crypto.randomUUID();
  const toSign = { ...payload, jti };
  let expiry = expiresIn || "15m";
  if (payload.mfa_pending) expiry = "5m";
  if (payload.refresh) expiry = "7d";
  if (payload.mfa_verified && !expiresIn) expiry = "5m";
  return await new SignJWT(toSign)
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime(expiry)
    .sign(secret);
};

// Helper to revoke a token (e.g., on logout)
export const revokeToken = (jti: string) => {
  revokedTokens.add(jti);
};

function hasAnyRole(c: import("hono").Context, roles: string[]): boolean {
  const userRole = c.get("role");
  return typeof userRole === "string" && roles.includes(userRole);
}

// Role guards
export const requireAuditorOrAbove = async (c: import("hono").Context, next: () => Promise<void>) => {
  if (!hasAnyRole(c, ["auditor", "viewer", "member", "admin", "owner"])) {
    return c.json({ error: "forbidden", code: 403 }, 403);
  }
  await next();
};

export const requireMemberOrAbove = async (c: import("hono").Context, next: () => Promise<void>) => {
  if (!hasAnyRole(c, ["member", "admin", "owner"])) {
    return c.json({ error: "forbidden", code: 403 }, 403);
  }
  await next();
};

export const requireAdminOrAbove = async (c: import("hono").Context, next: () => Promise<void>) => {
  if (!hasAnyRole(c, ["admin", "owner"])) {
    return c.json({ error: "forbidden", code: 403 }, 403);
  }
  await next();
};

// Legacy role check middleware — verifies user has required role
export const requireRole = (role: string) => {
  return async (c: import("hono").Context, next: () => Promise<void>) => {
    const userRole = c.get("role");
    if (userRole !== role && userRole !== "owner") {
      return c.json({ error: "forbidden", code: 403 }, 403);
    }
    await next();
  };
};

// Superadmin check middleware — verifies user.is_superadmin === true
export const requireSuperadmin = async (c: import("hono").Context, next: () => Promise<void>) => {
  const userId = c.get("userId");
  if (!userId) {
    return c.json({ error: "superadmin_required", code: 403 }, 403);
  }
  const sql = neon((c.env as any)?.DATABASE_URL || process.env.DATABASE_URL || "");
  const [user] = await sql`SELECT id, email, is_superadmin FROM users WHERE id = ${userId} LIMIT 1`;
  if (!user || !user.is_superadmin) {
    return c.json({ error: "superadmin_required", code: 403 }, 403);
  }
  await next();
};

// Helper to get token payload (for middleware-less use)
export const verifyTokenPayload = async (token: string) => {
  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    return payload;
  } catch { // fail-open: ignore non-critical failure
    return null;
  }
};
