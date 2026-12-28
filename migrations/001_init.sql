-- tenants, users, scans, questionnaire, compliance tables
-- all tables have tenant_id for multi-tenant isolation

CREATE TABLE IF NOT EXISTS tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  plan TEXT DEFAULT 'free' NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT DEFAULT 'owner' NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS security_scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  target_url TEXT NOT NULL,
  status TEXT DEFAULT 'pending' NOT NULL,
  findings JSONB DEFAULT '[]'::jsonb NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL,
  completed_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS questionnaire_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  answer_text TEXT NOT NULL,
  confidence_score INTEGER DEFAULT 0,
  framework TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS compliance_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  framework TEXT NOT NULL,
  task_name TEXT NOT NULL,
  status TEXT DEFAULT 'pending' NOT NULL,
  evidence_url TEXT,
  updated_at TIMESTAMP DEFAULT now() NOT NULL
);

-- indexes for tenant-scoped queries
CREATE INDEX IF NOT EXISTS idx_scans_tenant_created ON security_scans (tenant_id, created_at);
CREATE INDEX IF NOT EXISTS idx_answers_tenant_created ON questionnaire_answers (tenant_id, created_at);