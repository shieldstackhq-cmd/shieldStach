export async function getScanCredKey(env: any, kid: string): Promise<CryptoKey> {
  const keyStr = env.SCAN_CRED_KEY;
  if (!keyStr) throw new Error("scan_cred_key_not_configured");
  if (kid === "global" || !kid) {
    const keyBytes = Uint8Array.from(atob(keyStr), (c: string) => c.charCodeAt(0));
    return crypto.subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  }
  // Derive tenant-specific key via HKDF using tenant kid as salt
  const keyBytes = Uint8Array.from(atob(keyStr), (c: string) => c.charCodeAt(0));
  const baseKey = await crypto.subtle.importKey("raw", keyBytes, "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: new TextEncoder().encode(kid), info: new TextEncoder().encode("shieldx-scan-cred") },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

export async function getActiveTenantKid(env: any, sql: any, tenantId: string): Promise<string | null> {
  try {
    const rows = await sql`SELECT kid FROM tenant_keys WHERE tenant_id = ${tenantId} AND (status = 'active' OR status IS NULL) ORDER BY created_at DESC LIMIT 1`;
    return rows?.[0]?.kid || null;
  } catch { // fail-open: ignore non-critical failure
    return null;
  }
}
