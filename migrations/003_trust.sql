-- Migration 003: Trust events and public Trust Center opt-in
-- Every existing write path emits one trust_event row (foundation of the evidence graph).

ALTER TABLE tenants ADD COLUMN IF NOT EXISTS public_trust BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE tenants ADD COLUMN IF NOT EXISTS slug TEXT;

CREATE TABLE IF NOT EXISTS trust_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL CHECK (event_type IN ('scan_created', 'finding_added', 'answer_saved', 'task_completed')),
  resource_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_trust_events_tenant_created ON trust_events (tenant_id, created_at DESC);

-- Compatibility: some deployments created compliance_tasks with (task, completed)
-- before the (task_name, status, evidence_url, updated_at) shape used by the API.
ALTER TABLE compliance_tasks ADD COLUMN IF NOT EXISTS task_name TEXT;
ALTER TABLE compliance_tasks ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending';
ALTER TABLE compliance_tasks ADD COLUMN IF NOT EXISTS evidence_url TEXT;
ALTER TABLE compliance_tasks ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT now() NOT NULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'compliance_tasks' AND column_name = 'task') THEN
    EXECUTE 'UPDATE compliance_tasks SET task_name = COALESCE(task_name, task)';
    EXECUTE 'UPDATE compliance_tasks SET status = ''done'' WHERE completed = true';
    EXECUTE 'ALTER TABLE compliance_tasks ALTER COLUMN task DROP NOT NULL';
  END IF;
END $$;
