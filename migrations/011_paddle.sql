ALTER TABLE tenants ADD COLUMN IF NOT EXISTS paddle_customer_id text;
CREATE INDEX IF NOT EXISTS idx_tenants_paddle_customer ON tenants(paddle_customer_id) WHERE paddle_customer_id IS NOT NULL;