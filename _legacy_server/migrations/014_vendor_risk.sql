-- Migration 014: Vendor Risk v2 - sub-processors and certifications

ALTER TABLE vendors ADD COLUMN IF NOT EXISTS sub_processors JSONB DEFAULT '[]'::jsonb;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS certifications JSONB DEFAULT '[]'::jsonb;