import { neon } from "@neondatabase/serverless";

type Severity = "low" | "medium" | "high" | "critical";
const SEV_RANK: Record<Severity, number> = { low: 0, medium: 1, high: 2, critical: 3 };

function sevRank(s: string): number {
  return SEV_RANK[String(s || "").toLowerCase() as Severity] ?? 0;
}

function minSeverityOk(channelMin: string, findingSev: string): boolean {
  return sevRank(findingSev) >= sevRank(channelMin);
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(mac)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function deliverAlert(env: any, tenantId: string, finding: any): Promise<void> {
  const sql = neon(env.DATABASE_URL);
  const channels = await sql`
    SELECT * FROM alert_channels WHERE tenant_id = ${tenantId} AND enabled = true
  `;

  const category = String(finding?.owasp_category || finding?.category || "finding");
  const findingSev = String(finding?.severity || "medium");

  for (const ch of channels) {
    if (!minSeverityOk(ch.min_severity, findingSev)) continue;

    const config = (typeof ch.config === "string" ? JSON.parse(ch.config) : ch.config) || {};
    let endpoint = "";
    const type = ch.type;

    if (type === "webhook") endpoint = config.url;
    else if (type === "slack") endpoint = config.webhook_url;
    else if (type === "email") endpoint = config.to || config.email || "email";

    if (!endpoint) continue;

    // Dedup: check within 24h
    const recent = await sql`
      SELECT count(*)::int AS c FROM alert_deliveries
      WHERE tenant_id = ${tenantId} AND category = ${category} AND endpoint = ${endpoint}
        AND attempted_at > now() - INTERVAL '24 hours'
    `;
    if (Number(recent[0]?.c || 0) > 0) continue;

    // Email without key
    if (type === "email" && !env.RESEND_API_KEY) {
      await sql`
        INSERT INTO alert_deliveries (channel_id, tenant_id, category, endpoint, status, attempted_at, completed_at)
        VALUES (${ch.id}, ${tenantId}, ${category}, ${endpoint}, 'skipped_no_key', now(), now())
      `;
      continue;
    }

    const payload = {
      tenant_id: tenantId,
      category,
      severity: findingSev,
      finding,
      timestamp: new Date().toISOString(),
    };
    const payloadStr = JSON.stringify(payload);

    let finalStatus = "failed";
    let responseCode: number | null = null;
    let error: string | null = null;
    let completedAt: string | null = null;

    const maxAttempts = type === "webhook" ? 3 : 1;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        let res: Response;
        if (type === "webhook") {
          const sig = await hmacSha256Hex(env.SCAN_CRED_KEY || env.JWT_SECRET || "secret", payloadStr);
          res = await fetchWithTimeout(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-ShieldX-Signature": sig,
            },
            body: payloadStr,
          }, 5000);
        } else if (type === "slack") {
          res = await fetchWithTimeout(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: `ShieldX alert: ${category} (${findingSev})` }),
          }, 5000);
        } else if (type === "email") {
          res = await fetchWithTimeout("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${env.RESEND_API_KEY}`,
            },
            body: JSON.stringify({
              from: "alerts@shieldx.dev",
              to: [endpoint],
              subject: `ShieldX alert: ${category}`,
              text: payloadStr,
            }),
          }, 5000);
        } else {
          throw new Error("unknown_channel_type");
        }

        responseCode = res.status;
        if (res.ok) {
          finalStatus = String(res.status);
          completedAt = new Date().toISOString();
          break;
        } else {
          error = `http_${res.status}`;
        }
      } catch (e) {
        // fail-open: record the delivery error, do not throw
        error = String((e as { message?: string })?.message || e);
      }

      // backoff for retries
      if (attempt < maxAttempts - 1) {
        await new Promise((r) => setTimeout(r, 200 * Math.pow(2, attempt)));
      }
    }


    await sql`
      INSERT INTO alert_deliveries (channel_id, tenant_id, category, endpoint, status, response_code, error, attempted_at, completed_at)
      VALUES (${ch.id}, ${tenantId}, ${category}, ${endpoint}, ${finalStatus}, ${responseCode}, ${error}, now(), ${completedAt})
    `;
  }
}
