-- Migration 012: Evidence Graph v2, Remediation Proposals, Approvals, Vendor Risk
CREATE TABLE IF NOT EXISTS remediation_proposals (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  finding_id text NOT NULL,
  scan_id uuid NOT NULL REFERENCES security_scans(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('a05_headers','a02_hsts','manual')),
  diff text NOT NULL,
  status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed','accepted','rejected','applied')),
  created_at timestamptz DEFAULT now(),
  applied_at timestamptz
);

CREATE TABLE IF NOT EXISTS approvals (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  action_type text NOT NULL CHECK (action_type IN ('enable_auto_fix','invite_admin','connect_sso','change_plan')),
  payload jsonb NOT NULL DEFAULT '{}',
  requested_by uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  decided_by uuid REFERENCES users(id),
  decided_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS vendors (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  domain text NOT NULL,
  category text,
  risk_level text NOT NULL DEFAULT 'unknown' CHECK (risk_level IN ('low','medium','high','unknown')),
  last_checked_at timestamptz,
  findings_summary jsonb,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_remediation_proposals_tenant ON remediation_proposals(tenant_id);
CREATE INDEX IF NOT EXISTS idx_remediation_proposals_scan ON remediation_proposals(scan_id);
CREATE INDEX IF NOT EXISTS idx_approvals_tenant ON approvals(tenant_id);
CREATE INDEX IF NOT EXISTS idx_approvals_status ON approvals(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_vendors_tenant ON vendors(tenant_id);