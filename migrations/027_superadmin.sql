-- Migration 027: Superadmin role and admin audit log

-- Add is_superadmin column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_superadmin boolean NOT NULL DEFAULT false;

-- Create admin_audit_log table
CREATE TABLE IF NOT EXISTS admin_audit_log (
    id uuid primary key default gen_random_uuid(),
    admin_user_id uuid not null,
    action text not null,
    target_type text,
    target_id text,
    metadata jsonb default '{}',
    created_at timestamptz default now()
);
CREATE INDEX idx_admin_audit_admin ON admin_audit_log(admin_user_id, created_at DESC);

-- Create error_log table
CREATE TABLE IF NOT EXISTS error_log (
    id uuid primary key default gen_random_uuid(),
    tenant_id uuid,
    route text,
    method text,
    status int,
    error_message text,
    request_id text,
    created_at timestamptz default now()
);
CREATE INDEX idx_error_log_created ON error_log(created_at DESC);

-- Grant superadmin to the founder's user only
UPDATE users SET is_superadmin = true WHERE email = 'yatichbrian99@gmail.com';