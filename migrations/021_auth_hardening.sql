-- Migration 021: Auth hardening tables

-- Create email_verifications table
CREATE TABLE IF NOT EXISTS email_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  email text not null,
  token_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz default now()
);
CREATE INDEX IF NOT EXISTS idx_email_verifications_user ON email_verifications(user_id);

-- Create password_resets table
CREATE TABLE IF NOT EXISTS password_resets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz default now()
);

-- Create user_mfa table
CREATE TABLE IF NOT EXISTS user_mfa (
  user_id uuid primary key references users(id) on delete cascade,
  totp_secret_enc text not null,
  totp_secret_iv text not null,
  enabled boolean not null default false,
  recovery_codes_hashed text[] not null default '{}',
  failed_attempts int not null default 0,
  locked_until timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Create user_sessions table
CREATE TABLE IF NOT EXISTS user_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  refresh_token_hash text not null,
  user_agent text,
  ip text,
  created_at timestamptz default now(),
  last_used_at timestamptz default now(),
  revoked_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user ON user_sessions(user_id, revoked_at);

-- Add columns to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at timestamptz;

-- Add audit_logs rows for new auth events (baseline)
-- Note: audit_logs table assumed to exist from migration 002
INSERT INTO audit_logs (action, category, details, created_at) VALUES
  ('migration_021_applied', 'system', '{"tables": ["email_verifications", "password_resets", "user_mfa", "user_sessions"]}', now()),
  ('email_verification_enabled', 'auth', '{"description": "Email verification system enabled"}', now()),
  ('password_reset_enabled', 'auth', '{"description": "Password reset system enabled"}', now()),
  ('mfa_enabled_default', 'auth', '{"description": "MFA system tables created, disabled by default"}', now()),
  ('sessions_enabled', 'auth', '{"description": "Session management tables created"}', now())
ON CONFLICT DO NOTHING;