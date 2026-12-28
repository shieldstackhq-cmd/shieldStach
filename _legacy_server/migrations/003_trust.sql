-- Migration 003: Trust events and public Trust Center opt-in
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS public_trust BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS slug TEXT;

CREATE TABLE IF NOT EXISTS trust_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('scan_created', 'finding_added', 'answer_saved', 'task_completed')),
  resource_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_trust_events_tenant_created ON trust_events (tenant_id, created_at DESC);
