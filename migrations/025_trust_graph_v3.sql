-- Migration 025: Trust Graph v3 - Closed Loop Propagation

-- Add last_auto_update to vendors
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS last_auto_update timestamptz;

-- Add last_auto_update to ai_systems
ALTER TABLE ai_systems ADD COLUMN IF NOT EXISTS last_auto_update timestamptz;
-- Add metadata column for risk events flags (permissions_warning, etc.)
ALTER TABLE ai_systems ADD COLUMN IF NOT EXISTS metadata jsonb DEFAULT '{}'::jsonb;

-- Create vendor_risk_events table
CREATE TABLE IF NOT EXISTS vendor_risk_events (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  vendor_id uuid NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  finding_id text NOT NULL,
  event_type text NOT NULL CHECK (event_type IN ('finding_detected','finding_resolved','risk_level_changed')),
  previous_risk_level text NOT NULL,
  new_risk_level text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vendor_risk_events_tenant ON vendor_risk_events(tenant_id);
CREATE INDEX IF NOT EXISTS idx_vendor_risk_events_vendor ON vendor_risk_events(vendor_id);
CREATE INDEX IF NOT EXISTS idx_vendor_risk_events_created ON vendor_risk_events(created_at DESC);

-- Create ai_system_risk_events table
CREATE TABLE IF NOT EXISTS ai_system_risk_events (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  ai_system_id uuid NOT NULL REFERENCES ai_systems(id) ON DELETE CASCADE,
  finding_id text NOT NULL,
  event_type text NOT NULL CHECK (event_type IN ('finding_detected','finding_resolved','risk_level_changed')),
  previous_risk_level text NOT NULL,
  new_risk_level text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_system_risk_events_tenant ON ai_system_risk_events(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ai_system_risk_events_ai_system ON ai_system_risk_events(ai_system_id);
CREATE INDEX IF NOT EXISTS idx_ai_system_risk_events_created ON ai_system_risk_events(created_at DESC);