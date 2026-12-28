import { Hono } from "hono";
import { neon } from "@neondatabase/serverless";
import { verifyAuth } from "../middleware/auth";
import { scan } from "../lib/scanner/python-client";

const router = new Hono();

// POST /api/scans - Run a security scan
router.post("/", verifyAuth, async (c) => {
  const sql = neon((c.env as any).DATABASE_URL);
  const body = await c.req.json() as { target_url?: string; credential_id?: string };
  const targetUrl = body.target_url;
  const tenantId = (c as any).get("tenantId");

  if (!targetUrl) {
    return c.json({ error: "target_url required" }, 400);
  }

  // Plan-based scan limits
  const [tenant] = await sql`SELECT plan FROM tenants WHERE id = ${tenantId} LIMIT 1`;
  const plan = tenant?.plan ?? "free";
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
  const thisMonthScans = await sql`SELECT count(*) AS c FROM security_scans WHERE tenant_id = ${tenantId} AND created_at >= ${monthStart}`;

  // Enforce limits per plan
  if (plan === "free" && (thisMonthScans[0]?.c ?? 0) >= 1) {
    return c.json({ error: "free_scan_limit" }, 402);
  }
  if (plan === "starter" && (thisMonthScans[0]?.c ?? 0) >= 10) {
    return c.json({ error: "starter_scan_limit" }, 429);
  }
  if (plan === "growth" && (thisMonthScans[0]?.c ?? 0) >= 100) {
    return c.json({ error: "growth_scan_limit" }, 429);
  }
  if (plan === "enterprise") {
    // enterprise: unlimited
  }

  // Look up credential if provided
  let authPayload = undefined;
  if (body.credential_id) {
    const [cred] = await sql`SELECT type, encrypted_value FROM scan_credentials WHERE id = ${body.credential_id} AND tenant_id = ${tenantId} LIMIT 1`;
    if (cred) {
      const keyStr = (c.env as any).SCAN_CRED_KEY;
      if (keyStr) {
        const keyBytes = Uint8Array.from(atob(keyStr), (c) => c.charCodeAt(0));
        const key = await crypto.subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, ["encrypt"]);
        const [iv, ...ctParts] = cred.encrypted_value.split(":");
        const ctB64 = ctParts.join(":");
        const rawCt = new Uint8Array(atob(ctB64).split('').map((c: string) => c.charCodeAt(0)));
        const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(atob(iv).split('').map((c: string) => c.charCodeAt(0))) }, key, rawCt);
        const val = new TextDecoder().decode(decrypted);
        if (cred.type === "bola_pair") {
          const bola = JSON.parse(val);
          authPayload = { auth_pair: { a: bola.a_value, b: bola.b_value, target_path: bola.target_path } };
        } else if (cred.type === "bearer") {
          authPayload = { auth: { type: "bearer", value: val } };
        } else if (cred.type === "basic") {
          authPayload = { auth: { type: "basic", value: val } };
        } else if (cred.type === "cookie") {
          authPayload = { auth: { type: "cookie", value: val } };
        } else if (cred.type === "header") {
          authPayload = { auth: { type: "header", value: val } };
        }
      }
    }
  }

  // Try Python Worker first
  const result = await scan(c.env, targetUrl, authPayload);

  // If Python Worker fails, return error response
  if (result.status === "error") {
    return c.json(
      { error: result.error || "scanner_unavailable" },
      502
    );
  }

  return c.json(result);
});

export { router as scansRouter };