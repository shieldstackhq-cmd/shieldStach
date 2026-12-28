-- Migration 033: Cron state for the weekly pilot activation digest
CREATE TABLE IF NOT EXISTS cron_state (
  key text primary key,
  last_run_at timestamptz,
  value jsonb default '{}'
);
INSERT INTO cron_state (key, last_run_at) VALUES ('weekly_digest', NULL) ON CONFLICT DO NOTHING;
