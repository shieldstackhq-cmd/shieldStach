import { neon } from "@neondatabase/serverless";

interface FlagCache {
  data: Record<string, boolean>;
  expiresAt: number;
}

let cache: FlagCache | null = null;
const CACHE_TTL_MS = 60000;

export async function isEnabled(env: any, key: string): Promise<boolean> {
  const flags = await getAllFlags(env);
  return flags[key] ?? false;
}

export async function getAllFlags(env: any): Promise<Record<string, boolean>> {
  const now = Date.now();
  if (cache && cache.expiresAt > now) {
    return cache.data;
  }
  try {
    const sql = neon(env.DATABASE_URL);
    // Ensure table exists
    await sql`CREATE TABLE IF NOT EXISTS feature_flags (key text primary key, enabled boolean not null default false, description text, updated_at timestamptz default now())`;
    // Insert defaults if table is empty
    const count = await sql`SELECT COUNT(*)::int AS c FROM feature_flags`;
    if (Number(count[0]?.c || 0) === 0) {
      const defaults = [
        { key: 'ai_inventory', enabled: true, desc: 'AI inventory scanning' },
        { key: 'share_links', enabled: true, desc: 'Shareable scan links' },
        { key: 'trust_center', enabled: true, desc: 'Trust center pages' },
        { key: 'webhooks', enabled: true, desc: 'Webhook integrations' },
        { key: 'sso', enabled: true, desc: 'SSO authentication' },
        { key: 'marketplace', enabled: false, desc: 'Plugin marketplace' },
        { key: 'vendor_risk', enabled: true, desc: 'Vendor risk assessment' },
        { key: 'batch_questionnaire', enabled: true, desc: 'Batch questionnaire processing' },
        { key: 'mfa_required', enabled: false, desc: 'Require MFA for all users' },
        { key: 'billing_live', enabled: false, desc: 'Billing and payments' },
      ];
      for (const d of defaults) {
        await sql`INSERT INTO feature_flags (key, enabled, description) VALUES (${d.key}, ${d.enabled}, ${d.desc}) ON CONFLICT (key) DO NOTHING`;
      }
    }
    const rows = await sql`SELECT key, enabled FROM feature_flags`;
    const data: Record<string, boolean> = {};
    for (const row of rows) {
      data[row.key] = row.enabled;
    }
    cache = { data, expiresAt: now + CACHE_TTL_MS };
    return data;
  } catch (e) {
    // fail-open: feature flags fall back to cached/default values
    console.error("Feature flags fetch error:", e);
    return cache?.data ?? {};
  }
}

export function invalidateCache(): void {
  cache = null;
}
