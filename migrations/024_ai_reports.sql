-- Migration 024: AI Reports Config

CREATE TABLE IF NOT EXISTS ai_reports (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  scan_id uuid references security_scans(id) on delete set null,
  report_type text not null default 'scan_summary',
  prompt text not null,
  response text,
  model text,
  provider text,
  status text not null default 'pending',
  error text,
  created_at timestamptz default now(),
  completed_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_ai_reports_tenant ON ai_reports(tenant_id, created_at DESC);