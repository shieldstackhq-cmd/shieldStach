import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { verifyAuth } from "../middleware/auth";

const router = new Hono();

// POST /api/scan-credentials - Create credential
router.post("/", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  
  // Enforce starter+ plan
  const [tenant] = await sql`SELECT plan FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  if (tenant?.plan === 'free') {
    return c.json({ error: "auth_scanning_requires_paid_plan" }, 403);
  }
  
  const body = await c.req.json() as { name: string; type: string; value?: string; a_value?: string; b_value?: string; target_path?: string };

  // Handle bola_pair type specially
  if (body.type === "bola_pair") {
    if (!body.a_value || !body.b_value || !body.target_path) {
      return c.json({ error: "a_value, b_value, target_path required for bola_pair" }, 400);
    }
    // Encrypt both values as JSON
    const bolaPayload = JSON.stringify({ a_value: body.a_value, b_value: body.b_value, target_path: body.target_path });
    const keyStr = (c.env as any).SCAN_CRED_KEY;
    if (!keyStr) {
      return c.json({ error: "scan_cred_key_not_configured" }, 503);
    }
    const keyBytes = Uint8Array.from(atob(keyStr), (c) => c.charCodeAt(0));
    const key = await crypto.subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, ["encrypt"]);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(bolaPayload));
    const ivB64 = btoa(String.fromCharCode(...iv));
    const ctB64 = btoa(String.fromCharCode(...new Uint8Array(ciphertext)));
    const encryptedValue = `${ivB64}:${ctB64}`;
    const [cred] = await sql`
      INSERT INTO scan_credentials (tenant_id, name, type, encrypted_value, kid)
      VALUES (${tenantId}, ${body.name}, 'bola_pair', ${encryptedValue}, 'v1')
      RETURNING id, tenant_id, name, type, kid, created_at
    `;
    return c.json(cred);
  }
  
  // Encrypt value using AES-GCM with SCAN_CRED_KEY
  if (!body.value) {
    return c.json({ error: "value required" }, 400);
  }
  const keyStr = (c.env as any).SCAN_CRED_KEY;
  if (!keyStr) {
    return c.json({ error: "scan_cred_key_not_configured" }, 503);
  }
  
  const keyBytes = Uint8Array.from(atob(keyStr), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(body.value));
  
  // Store as base64: iv:ciphertext
  const ivB64 = btoa(String.fromCharCode(...iv));
  const ctB64 = btoa(String.fromCharCode(...new Uint8Array(ciphertext)));
  const encryptedValue = `${ivB64}:${ctB64}`;
  
  const [cred] = await sql`
    INSERT INTO scan_credentials (tenant_id, name, type, encrypted_value, kid)
    VALUES (${tenantId}, ${body.name}, ${body.type}, ${encryptedValue}, 'v1')
    RETURNING id, tenant_id, name, type, kid, created_at
  `;
  
  return c.json(cred);
});

// GET /api/scan-credentials - List credentials (no values)
router.get("/", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const creds = await sql`
    SELECT id, tenant_id, name, type, kid, created_at FROM scan_credentials WHERE tenant_id = ${tenantId} ORDER BY created_at DESC
  `;
  return c.json(creds);
});

// DELETE /api/scan-credentials/:id - Delete credential
router.delete("/:id", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const tenantId = (c as any).get("tenantId");
  const id = c.req.param("id");
  await sql`DELETE FROM scan_credentials WHERE id = ${id} AND tenant_id = ${tenantId}`;
  return c.json({ success: true });
});

export { router as scanCredentialsRouter };