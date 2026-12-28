// Weekly founder digest: funnel stats for the last 7 days, sent at most once every 6 days.
import { neon } from "@neondatabase/serverless";

export type DigestEnv = {
  DATABASE_URL: string;
  RESEND_API_KEY?: string;
  FOUNDER_EMAIL?: string;
};

export type WeeklyDigestStats = {
  signups: number;
  pilot_activations: number;
  scans: number;
  share_link_views: number;
  trust_center_views: number;
  outreach_contacted: number;
  outreach_replied: number;
  outreach_pilot: number;
  outreach_paying: number;
  total_tenants: number;
  total_paying: number;
  pilot_active_count: number;
};

const SIX_DAYS_MS = 6 * 24 * 60 * 60 * 1000;

function countOf(rows: unknown): number {
  const row = Array.isArray(rows) ? (rows[0] as { c?: unknown } | undefined) : undefined;
  return Number(row?.c ?? 0);
}

function digestHtml(stats: WeeklyDigestStats): string {
  const items: [string, number][] = [
    ["Signups (7d)", stats.signups],
    ["Pilot activations (7d)", stats.pilot_activations],
    ["Scans (7d)", stats.scans],
    ["Share link views (7d)", stats.share_link_views],
    ["Trust Center views (7d)", stats.trust_center_views],
    ["Outreach contacted (7d)", stats.outreach_contacted],
    ["Outreach replied (7d)", stats.outreach_replied],
    ["Outreach pilots started (7d)", stats.outreach_pilot],
    ["Outreach became paying (7d)", stats.outreach_paying],
    ["Total tenants", stats.total_tenants],
    ["Total paying", stats.total_paying],
    ["Active pilots", stats.pilot_active_count],
  ];
  return `<p>ShieldX funnel — last 7 days</p>
<ul>
${items.map(([label, value]) => `<li>${label}: <strong>${value}</strong></li>`).join("\n")}
</ul>
<p><a href="https://shieldex.dev/admin/outreach">Open outreach tracker</a> · <a href="https://shieldex.dev/admin/overview">Open admin overview</a></p>`;
}

export async function maybeSendWeeklyDigest(
  env: DigestEnv
): Promise<{ sent: boolean; stats?: WeeklyDigestStats; email_sent?: boolean | "not_configured" }> {
  const sql = neon(env.DATABASE_URL);

  const [state] = await sql`SELECT key, last_run_at FROM cron_state WHERE key = 'weekly_digest' LIMIT 1`;
  if (state?.last_run_at) {
    const lastRun = new Date(String(state.last_run_at)).getTime();
    if (!Number.isNaN(lastRun) && lastRun > Date.now() - SIX_DAYS_MS) {
      return { sent: false };
    }
  }

  const signups = await sql`SELECT COUNT(*)::int AS c FROM tenants WHERE created_at >= now() - interval '7 days'`;
  const pilotActivations = await sql`SELECT COUNT(*)::int AS c FROM pilot_activations WHERE started_at >= now() - interval '7 days'`;
  const scans = await sql`SELECT COUNT(*)::int AS c FROM security_scans WHERE created_at >= now() - interval '7 days'`;
  const shareLinkViews = await sql`SELECT COUNT(*)::int AS c FROM share_link_events WHERE event = 'viewed' AND created_at >= now() - interval '7 days'`;
  const trustCenterViews = await sql`SELECT COUNT(*)::int AS c FROM trust_events WHERE event_type = 'trust_center_viewed' AND created_at >= now() - interval '7 days'`;
  const outreachContacted = await sql`SELECT COUNT(*)::int AS c FROM outreach_prospects WHERE created_at >= now() - interval '7 days'`;
  const outreachReplied = await sql`SELECT COUNT(*)::int AS c FROM outreach_prospects WHERE replied_at >= now() - interval '7 days'`;
  const outreachPilot = await sql`SELECT COUNT(*)::int AS c FROM outreach_prospects WHERE pilot_started_at >= now() - interval '7 days'`;
  const outreachPaying = await sql`SELECT COUNT(*)::int AS c FROM outreach_prospects WHERE became_paying_at >= now() - interval '7 days'`;
  const totalTenants = await sql`SELECT COUNT(*)::int AS c FROM tenants`;
  const totalPaying = await sql`SELECT COUNT(*)::int AS c FROM tenants WHERE plan IN ('starter', 'growth', 'enterprise')`;
  const pilotActive = await sql`SELECT COUNT(*)::int AS c FROM pilot_activations WHERE ends_at > now()`;

  const stats: WeeklyDigestStats = {
    signups: countOf(signups),
    pilot_activations: countOf(pilotActivations),
    scans: countOf(scans),
    share_link_views: countOf(shareLinkViews),
    trust_center_views: countOf(trustCenterViews),
    outreach_contacted: countOf(outreachContacted),
    outreach_replied: countOf(outreachReplied),
    outreach_pilot: countOf(outreachPilot),
    outreach_paying: countOf(outreachPaying),
    total_tenants: countOf(totalTenants),
    total_paying: countOf(totalPaying),
    pilot_active_count: countOf(pilotActive),
  };

  let emailSent: boolean | "not_configured" = "not_configured";
  if (env.RESEND_API_KEY) {
    emailSent = false;
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "ShieldX <noreply@shieldex.dev>",
          to: [env.FOUNDER_EMAIL || "founder@shieldstack.dev"],
          subject: `ShieldX weekly — ${stats.signups} signups, ${stats.pilot_activations} pilots, ${stats.total_paying} paying`,
          html: digestHtml(stats),
        }),
      });
      emailSent = res.ok;
      if (!res.ok) {
        console.error("Weekly digest email failed:", res.status);
      }
    } catch (e) {
      console.error("Weekly digest email error:", e);
    }
  } else {
    console.warn("weekly_digest_email_not_configured");
  }

  await sql`
    INSERT INTO cron_state (key, last_run_at, value)
    VALUES ('weekly_digest', now(), ${JSON.stringify(stats)})
    ON CONFLICT (key) DO UPDATE SET last_run_at = now(), value = ${JSON.stringify(stats)}
  `;

  return { sent: true, stats, email_sent: emailSent };
}
