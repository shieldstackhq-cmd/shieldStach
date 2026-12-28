-- Migration 023: Guided Mode default + AI Agent Inventory v2

-- BUILD 2: Guided Mode default true for new tenants
ALTER TABLE tenants ALTER COLUMN guided_mode SET DEFAULT true;

-- BUILD 4: AI Agent Inventory v2 - add agent tracking columns
ALTER TABLE ai_systems ADD COLUMN IF NOT EXISTS agent_type text DEFAULT 'model';
ALTER TABLE ai_systems ADD COLUMN IF NOT EXISTS permissions jsonb DEFAULT '[]'::jsonb;
ALTER TABLE ai_systems ADD COLUMN IF NOT EXISTS data_access text[] DEFAULT '{}'::text[];
ALTER TABLE ai_systems ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;