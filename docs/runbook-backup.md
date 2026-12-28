# Backup and Restore Runbook

## Neon Point-in-Time Restore (PITR)

Neon provides automatic point-in-time restore for all branches. No manual backups are required for the Free and Pro tiers.

### How to restore to a timestamp

1. Open the Neon console: https://console.neon.tech
2. Select the project (shieldstack-api).
3. Go to **Branches** → select the `main` branch.
4. Click **Restore** → choose **Point in time**.
5. Enter the target timestamp (UTC). Neon shows a preview of the data at that time.
6. Confirm the restore. Neon creates a new branch with the restored data and swaps it in.

### How to verify after restore

Run these SQL queries against the restored database (via psql with DATABASE_URL or the Neon SQL editor):

```sql
SELECT COUNT(*) AS tenants_total FROM tenants;
SELECT COUNT(*) AS scans_total FROM security_scans;
SELECT COUNT(*) AS findings_total FROM findings;
SELECT COUNT(*) AS trust_events_total FROM trust_events;
SELECT COUNT(*) AS ai_systems_total FROM ai_systems;
SELECT COUNT(*) AS share_links_total FROM share_links;
SELECT COUNT(*) AS questionnaire_reviews_total FROM questionnaire_reviews;
```

Compare the counts to the last known good values. If all counts are reasonable, the restore is successful.

### How often to test restore

- Monthly: perform a test restore to a Neon branch (not the main branch) and verify counts.
- Before any migration: create a Neon branch snapshot first.

### How to snapshot before a migration

1. Open the Neon console → Branches → **Create branch**.
2. Name it `pre-migration-<date>` (e.g., `pre-migration-2026-12-20`).
3. Run the migration on the main branch.
4. If the migration fails, restore from the snapshot branch.

### No shell scripts

The founder uses the Neon console or psql with DATABASE_URL. No automated backup scripts are needed — Neon handles continuous backups automatically.
