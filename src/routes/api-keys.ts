// Tenant API key create, list, and revoke routes.
import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { authMiddleware } from "../middleware/auth";
import { auditLog } from "../lib/audit";

const router = new Hono();

const ALLOWED_SCOPES = ["scans:read", "scans:write", "questionnaire:read", "questionnaire:write", "trust:read", "compliance:read", "compliance:write"];

// POST /api/api-keys - Create API key
router.post("/", authMiddleware, async (c) => {
  try {
    const sql = neon((c.env as any).DATABASE_URL);
    const userId = (c as any).get("userId");
    // Step-up auth check
    const mfaRows = await sql`SELECT enabled FROM user_mfa WHERE user_id = ${userId} AND enabled = true`;
    if (mfaRows.length > 0 && !(c as any).get("mfa_verified")) {
      return c.json({ error: "mfa_step_up_required", challenge: "mfa_verify", code: 403 }, 403);
    }
    const tenantId = (c as any).get("tenantId");
    const body = await c.req.json() as { name?: string; scopes?: string[] };
    const name = body.name || "default";
    const requestedScopes = body.scopes || ["scans:read"];

    // Validate scopes against allowlist
    for (const s of requestedScopes) {
      if (!ALLOWED_SCOPES.includes(s)) {
        return c.json({ error: "invalid_scope", code: 400 }, 400);
      }
    }

    // Caller's scopes must be a superset of requested scopes
    const callerScopes: string[] = (c as any).get("scopes") || [];
    for (const s of requestedScopes) {
      if (!callerScopes.includes(s)) {
        return c.json({ error: "scope_insufficient", code: 403 }, 403);
      }
    }

    const scopes = requestedScopes;

    // Generate random key (32 bytes hex)
    const rawKey = crypto.randomUUID() + crypto.randomUUID();
    const prefix = rawKey.slice(0, 8);
    const keyHash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(rawKey))
      .then(buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join(''));

    const [apiKey] = await sql`
      INSERT INTO api_keys (tenant_id, name, key_hash, prefix, scopes)
      VALUES (${tenantId}, ${name}, ${keyHash}, ${prefix}, ${scopes})
      RETURNING id, name, prefix, scopes, created_at
    `;

    // Return plaintext key only once
    await auditLog(sql, "api_key_created", userId, tenantId, { name, prefix }, "api_key");
    return c.json({ key: rawKey, ...apiKey });
  } catch (e) {
    return c.json({ error: String(e), code: 500 }, 500);
  }
});

// GET /api/api-keys - List API keys
router.get("/", authMiddleware, async (c) => {
  try {
    const sql = neon((c.env as any).DATABASE_URL);
    const tenantId = (c as any).get("tenantId");
    const keys = await sql`
      SELECT id, name, prefix, scopes, created_at, last_used_at, revoked_at
      FROM api_keys
      WHERE tenant_id = ${tenantId}
      ORDER BY created_at DESC
    `;
    return c.json(keys);
  } catch (e) {
    return c.json({ error: String(e), code: 500 }, 500);
  }
});

// DELETE /api/api-keys/:id - Revoke API key
router.delete("/:id", authMiddleware, async (c) => {
  try {
    const sql = neon((c.env as any).DATABASE_URL);
    const tenantId = (c as any).get("tenantId");
    const id = c.req.param("id");
    await sql`
      UPDATE api_keys SET revoked_at = now()
      WHERE id = ${id} AND tenant_id = ${tenantId} AND revoked_at IS NULL
    `;
    const userId = (c as any).get("userId");
    await auditLog(sql, "api_key_revoked", userId, tenantId, { id }, "api_key");
    return c.json({ success: true });
  } catch (e) {
    return c.json({ error: String(e), code: 500 }, 500);
  }
});

export { router as apiKeysRouter };
