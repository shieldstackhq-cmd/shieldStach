-- Migration 020: Security Actions (Agentic Operator v1) + guided_mode
-- Deterministic action ranking. No ML model.

CREATE TABLE IF NOT EXISTS security_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  reason TEXT NOT NULL,
  impact_score INT NOT NULL,
  source_type TEXT NOT NULL,
  source_id UUID,
  status TEXT NOT NULL DEFAULT 'open',
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_actions_tenant_impact ON security_actions(tenant_id, impact_score DESC);

-- Add guided_mode to tenants
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS guided_mode BOOLEAN DEFAULT false;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS paused_until TIMESTAMPTZ;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS regional_pricing BOOLEAN DEFAULT false;