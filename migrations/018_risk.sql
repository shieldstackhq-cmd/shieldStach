-- Migration 018: Risk Assessment v1
-- Simple risk register: likelihood x impact = score. No automated analysis.

CREATE TABLE IF NOT EXISTS risks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  likelihood INT NOT NULL CHECK (likelihood >= 1 AND likelihood <= 5),
  impact INT NOT NULL CHECK (impact >= 1 AND impact <= 5),
  score INT GENERATED ALWAYS AS (likelihood * impact) STORED,
  status TEXT NOT NULL DEFAULT 'open',
  owner TEXT,
  mitigation TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_risks_tenant ON risks(tenant_id);
CREATE INDEX IF NOT EXISTS idx_risks_tenant_score ON risks(tenant_id, score DESC);