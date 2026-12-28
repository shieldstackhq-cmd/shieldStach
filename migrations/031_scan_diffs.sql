CREATE TABLE IF NOT EXISTS scan_diffs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  scan_id uuid not null references security_scans(id) on delete cascade,
  prev_scan_id uuid not null references security_scans(id) on delete cascade,
  new_findings int not null default 0,
  fixed_findings int not null default 0,
  still_open_findings int not null default 0,
  diff_json jsonb not null default '{}',
  created_at timestamptz default now()
);
CREATE INDEX IF NOT EXISTS idx_scan_diffs_tenant ON scan_diffs(tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_scan_diffs_scan ON scan_diffs(scan_id);
