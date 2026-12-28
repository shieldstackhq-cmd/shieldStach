import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { verifyAuth } from "../middleware/auth";
import crypto from "crypto";

const router = new Hono();

// POST /api/api-keys - Create API key
router.post("/", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const body = await c.req.json() as { name?: string; scopes?: string[] };
  const name = body.name || "default";
  const scopes = body.scopes || ["scans:read"];

  // Generate random key (32 bytes hex)
  const keyBytes = crypto.getRandomValues(new Uint8Array(32));
  const rawKey = Array.from(keyBytes).map(b => b.toString(16).padStart(2, '0')).join('');
  const prefix = rawKey.slice(0, 8);
  const keyHash = crypto.createHash("sha256").update(rawKey).digest("hex");

  const [apiKey] = await sql`
    INSERT INTO api_keys (tenant_id, name, key_hash, prefix, scopes)
    VALUES (${tenantId}, ${name}, ${keyHash}, ${prefix}, ${scopes})
    RETURNING id, name, prefix, scopes, created_at
  `;

  // Return plaintext key only once
  return c.json({ key: rawKey, ...apiKey });
});

// GET /api/api-keys - List API keys
router.get("/", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const keys = await sql`
    SELECT id, name, prefix, scopes, created_at, last_used_at, revoked_at
    FROM api_keys
    WHERE tenant_id = ${tenantId}
    ORDER BY created_at DESC
  `;
  return c.json(keys);
});

// DELETE /api/api-keys/:id - Revoke API key
router.delete("/:id", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  await sql`
    UPDATE api_keys SET revoked_at = now()
    WHERE id = ${id} AND tenant_id = ${tenantId} AND revoked_at IS NULL
  `;
  return c.json({ success: true });
});

export { router as apiKeysRouter };