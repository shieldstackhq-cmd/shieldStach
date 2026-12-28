-- Migration 010: Trust center config

ALTER TABLE tenants ADD COLUMN IF NOT EXISTS trust_center_config jsonb NOT NULL DEFAULT '{}'::jsonb;