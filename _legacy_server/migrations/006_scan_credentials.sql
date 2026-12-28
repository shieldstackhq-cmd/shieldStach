-- Migration 006: Scan credentials for authenticated scanning

CREATE TABLE IF NOT EXISTS scan_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('bearer', 'basic', 'cookie', 'header', 'bola_pair')),
  encrypted_value TEXT NOT NULL,
  kid TEXT NOT NULL DEFAULT 'v1',
  created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_scan_credentials_tenant ON scan_credentials(tenant_id);