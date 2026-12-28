import { neon } from "@neondatabase/serverless";
import { runScanner } from "./scanner";
import { emitTrustEvent } from "./trust";
import { deliverAlert } from "./alerts";
import { recordScanDiff } from "./scan-diff";
import { maybeSendWeeklyDigest } from "./weekly-digest";

type CronEnv = {
  DATABASE_URL: string;
  RESEND_API_KEY?: string;
  FOUNDER_EMAIL?: string;
};

async function sendPilotEndedEmail(env: CronEnv, to: string): Promise<boolean> {
  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "ShieldX <noreply@shieldex.dev>",
        to: [to],
        subject: "Your ShieldX pilot ended — here's how to keep Growth",
        html: `<p>Your 30-day ShieldX Growth pilot has ended.</p>
<p>Your workspace is now on the Free plan (1 scan per month). No card was charged and no payment is due.</p>
<p>If Growth features were useful, you can upgrade to Starter ($299/month) or Growth ($999/month) from your billing page:</p>
<p><a href="https://shieldex.dev/dashboard/billing">Open billing</a></p>
<p>If you have 15 minutes, reply to this email and tell us what worked and what did not.</p>
<p>Yatich, founder@shieldstack.dev</p>`,
      }),
    });
    return res.ok;
  } catch (e) {
    // fail-open: email failure must not block tenant downgrade or other cron work
    console.error("Pilot expiry email failed:", e);
    return false;
  }
}

export async function runPilotExpiry(env: CronEnv): Promise<{ expired: number; emails_sent: number }> {
  const sql = neon(env.DATABASE_URL);
  const expiredRows = await sql`
    SELECT t.id, t.name, (
      SELECT u.email FROM users u
      WHERE u.tenant_id = t.id
      ORDER BY CASE WHEN u.role = 'owner' THEN 0 ELSE 1 END, u.created_at ASC
      LIMIT 1
    ) AS owner_email
    FROM tenants t
    WHERE t.pilot_ends_at IS NOT NULL
      AND t.pilot_ends_at < now()
      AND t.plan = 'growth'
  `;

  let expired = 0;
  let emailsSent = 0;

  for (const row of expiredRows) {
    const tenantId = String(row.id);
    try {
      await sql`UPDATE tenants SET plan = 'free', pilot_ends_at = NULL WHERE id = ${tenantId}`;
      await sql`INSERT INTO audit_logs (tenant_id, action, resource_type, created_at) VALUES (${tenantId}, 'pilot_expired', 'pilot', now())`;
      expired++;
      if (row.owner_email) {
        try {
          const sent = await sendPilotEndedEmail(env, String(row.owner_email));
          if (sent) emailsSent++;
        } catch (e) {
          // fail-open: email failure must not block other tenants or other cron work
          console.error("Pilot expiry email error:", e);
        }
      }
    } catch (e) {
      console.error("Pilot expiry failed for tenant:", tenantId, e);
    }
  }

  return { expired, emails_sent: emailsSent };
}

export async function runScheduled(env: CronEnv): Promise<void> {
  const sql = neon(env.DATABASE_URL);

  // Weekly founder digest first: it sends at most once every 6 days on this cron.
  try {
    await maybeSendWeeklyDigest(env);
  } catch (e) {
    console.error("Weekly digest cron failed:", e);
  }

  // Run pilot expiry next so scheduled scan work cannot consume the subrequest
  // budget and block automatic downgrades.
  try {
    await runPilotExpiry(env);
  } catch (e) {
    console.error("Pilot expiry cron failed:", e);
  }

  try {
    const schedules = await sql`SELECT * FROM schedules WHERE enabled = true AND next_run_at <= now()`;
    for (const sched of schedules) {
      try {
        const result = await runScanner(sched.target_url);
        const { findings, status } = result;
        const [scan] = await sql`
          INSERT INTO security_scans (tenant_id, target_url, status, findings)
          VALUES (${sched.tenant_id}, ${sched.target_url}, ${status}, ${JSON.stringify(findings)})
          RETURNING *
        `;
        const diffResult = await recordScanDiff(sql, String(sched.tenant_id), sched.target_url, scan.id, findings);
        await emitTrustEvent(sql, sched.tenant_id, "scan_created", scan.id, {
          status,
          finding_count: findings.length,
          scheduled: true,
          diff_new_count: diffResult.new_count,
          diff_fixed_count: diffResult.fixed_count,
          diff_still_open_count: diffResult.still_open_count,
        });
        for (const f of diffResult.alert_findings) {
          try { await deliverAlert(env, sched.tenant_id, f); } catch (e) { console.error("Alert delivery failed:", e); }
        }
        await sql`UPDATE schedules SET last_run_at = now(), next_run_at = now() + INTERVAL '1 hour' WHERE id = ${sched.id}`;
        await sql`INSERT INTO schedule_runs (schedule_id, tenant_id, scan_id, status, run_at) VALUES (${sched.id}, ${sched.tenant_id}, ${scan.id}, ${status}, now())`;
      } catch (e) {
        console.error("Schedule failed:", e);
      }
    }
  } catch (e) {
    // fail-open: schedule processing failure must not break other cron work
    console.error("Scheduled scans query failed:", e);
  }
}
