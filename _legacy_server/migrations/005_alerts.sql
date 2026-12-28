-- Migration 005: Alert channels and deliveries

CREATE TABLE IF NOT EXISTS alert_channels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('email', 'slack', 'webhook')),
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  min_severity TEXT NOT NULL DEFAULT 'medium',
  enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS alert_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  channel_id UUID NOT NULL REFERENCES alert_channels(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  category TEXT,
  endpoint TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  sent_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_alert_channels_tenant ON alert_channels(tenant_id, enabled);
CREATE INDEX IF NOT EXISTS idx_alert_deliveries_tenant ON alert_deliveries(tenant_id, sent_at);
CREATE INDEX IF NOT EXISTS idx_alert_deliveries_dedup ON alert_deliveries(tenant_id, category, endpoint, sent_at);