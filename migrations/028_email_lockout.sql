CREATE TABLE IF NOT EXISTS email_lockouts (
  email_hash text primary key,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz default now()
);