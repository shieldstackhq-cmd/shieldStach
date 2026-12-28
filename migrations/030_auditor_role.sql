ALTER TABLE users ADD COLUMN IF NOT EXISTS auditor_expires_at timestamptz;
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('owner', 'admin', 'member', 'viewer', 'auditor'));
CREATE TABLE IF NOT EXISTS auditor_invites (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  auditor_email text not null,
  invited_by uuid not null,
  token_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz default now()
);
CREATE INDEX IF NOT EXISTS idx_auditor_invites_tenant ON auditor_invites(tenant_id);
