-- Migration 015: AI Systems Inventory v1
-- A structured inventory of the tenant's AI usage, not a security assessment.

CREATE TABLE IF NOT EXISTS ai_systems (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  provider TEXT NOT NULL,
  model TEXT,
  use_case TEXT,
  data_classes TEXT[] NOT NULL DEFAULT '{}',
  agent_permissions JSONB NOT NULL DEFAULT '[]'::jsonb,
  has_human_review BOOLEAN NOT NULL DEFAULT false,
  has_output_logging BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_systems_tenant ON ai_systems(tenant_id);