ALTER TABLE tenants ADD COLUMN IF NOT EXISTS pilot_ends_at timestamptz;
CREATE TABLE IF NOT EXISTS pilot_activations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  started_at timestamptz default now(),
  ends_at timestamptz not null,
  source text default 'web',
  created_at timestamptz default now()
);
CREATE INDEX IF NOT EXISTS idx_pilot_activations_tenant ON pilot_activations(tenant_id);
