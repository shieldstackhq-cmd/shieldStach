-- Migration 022: Feature flags

CREATE TABLE IF NOT EXISTS feature_flags (
  key text primary key,
  enabled boolean not null default false,
  description text,
  updated_at timestamptz default now()
);

INSERT INTO feature_flags (key, enabled, description) VALUES
  ('ai_inventory', true, 'AI inventory scanning'),
  ('share_links', true, 'Shareable scan links'),
  ('trust_center', true, 'Trust center pages'),
  ('webhooks', true, 'Webhook integrations'),
  ('sso', true, 'SSO authentication'),
  ('marketplace', false, 'Plugin marketplace'),
  ('vendor_risk', true, 'Vendor risk assessment'),
  ('batch_questionnaire', true, 'Batch questionnaire processing'),
  ('mfa_required', false, 'Require MFA for all users'),
  ('billing_live', false, 'Billing and payments')
ON CONFLICT (key) DO NOTHING;