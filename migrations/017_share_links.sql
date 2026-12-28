-- Migration 017: Share Links for buyer-facing review packages
CREATE TABLE IF NOT EXISTS share_links (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  token_hash text not null,
  label text,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz default now()
);
CREATE INDEX IF NOT EXISTS idx_share_links_tenant ON share_links(tenant_id);

CREATE TABLE IF NOT EXISTS share_link_events (
  id uuid primary key default gen_random_uuid(),
  share_link_id uuid not null references share_links(id) on delete cascade,
  event text not null,
  ip text,
  user_agent text,
  created_at timestamptz default now()
);
CREATE INDEX IF NOT EXISTS idx_share_link_events_link ON share_link_events(share_link_id);
