-- Migration 013: Alert delivery schema fix + schedule runs

-- Ensure alert_channels table exists with required columns
CREATE TABLE IF NOT EXISTS alert_channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  min_severity TEXT NOT NULL DEFAULT 'medium',
  enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Ensure alert_deliveries table exists with required columns
CREATE TABLE IF NOT EXISTS alert_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  channel_id UUID NOT NULL REFERENCES alert_channels(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  category TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  status TEXT NOT NULL,
  response_code INT,
  error TEXT,
  attempted_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ
);

-- Add missing columns to existing alert_deliveries table (idempotent)
ALTER TABLE alert_deliveries ADD COLUMN IF NOT EXISTS channel_id UUID REFERENCES alert_channels(id) ON DELETE CASCADE;
ALTER TABLE alert_deliveries ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE alert_deliveries ADD COLUMN IF NOT EXISTS endpoint TEXT;
ALTER TABLE alert_deliveries ADD COLUMN IF NOT EXISTS status TEXT;
ALTER TABLE alert_deliveries ADD COLUMN IF NOT EXISTS response_code INT;
ALTER TABLE alert_deliveries ADD COLUMN IF NOT EXISTS error TEXT;
ALTER TABLE alert_deliveries ADD COLUMN IF NOT EXISTS attempted_at TIMESTAMPTZ DEFAULT now();
ALTER TABLE alert_deliveries ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_alert_channels_tenant ON alert_channels(tenant_id, enabled);
CREATE INDEX IF NOT EXISTS idx_alert_deliveries_tenant ON alert_deliveries(tenant_id, attempted_at);
CREATE INDEX IF NOT EXISTS idx_alert_deliveries_dedup ON alert_deliveries(tenant_id, category, endpoint, attempted_at);

-- Schedule runs tracking
CREATE TABLE IF NOT EXISTS schedule_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id UUID NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL,
  scan_id UUID,
  status TEXT NOT NULL,
  run_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_schedule_runs_schedule ON schedule_runs(schedule_id, run_at DESC);