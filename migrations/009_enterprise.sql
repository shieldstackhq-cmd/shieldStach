-- Migration 009: Enterprise features

CREATE TABLE IF NOT EXISTS sso_configs (
  tenant_id uuid PRIMARY KEY REFERENCES tenants(id) ON DELETE CASCADE,
  provider text,
  metadata_url text,
  enabled boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tenant_keys (
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  kid text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz DEFAULT now(),
  PRIMARY KEY (tenant_id, kid)
);

ALTER TABLE tenants ADD COLUMN IF NOT EXISTS region text NOT NULL DEFAULT 'us-east-1';