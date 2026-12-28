-- Migration 032: Admin outreach tracker + seed the 14 existing cold-email recipients
CREATE TABLE IF NOT EXISTS outreach_prospects (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  company text,
  founder_name text,
  source text default 'cold_email',
  stage text not null default 'contacted',
  notes text,
  replied_at timestamptz,
  pilot_started_at timestamptz,
  became_paying_at timestamptz,
  lost_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
CREATE INDEX IF NOT EXISTS idx_outreach_stage ON outreach_prospects(stage);
ALTER TABLE outreach_prospects DROP CONSTRAINT IF EXISTS outreach_stage_check;
ALTER TABLE outreach_prospects ADD CONSTRAINT outreach_stage_check CHECK (stage IN ('contacted', 'replied', 'pilot', 'paying', 'lost'));

-- Seed: exact 14 unique recipients from docs/PILOT-REPLY-EMAIL.md section 4.
INSERT INTO outreach_prospects (email, source, stage, notes) VALUES
  ('hello@tennr.com', 'cold_email', 'contacted', 'Seeded from docs/PILOT-REPLY-EMAIL.md section 4'),
  ('gal@traceloop.com', 'cold_email', 'contacted', 'Seeded from docs/PILOT-REPLY-EMAIL.md section 4'),
  ('nir@traceloop.com', 'cold_email', 'contacted', 'Seeded from docs/PILOT-REPLY-EMAIL.md section 4'),
  ('jeremy@trackstarhq.com', 'cold_email', 'contacted', 'Seeded from docs/PILOT-REPLY-EMAIL.md section 4'),
  ('founders@trackstarhq.com', 'cold_email', 'contacted', 'Seeded from docs/PILOT-REPLY-EMAIL.md section 4'),
  ('hello@trigger.dev', 'cold_email', 'contacted', 'Seeded from docs/PILOT-REPLY-EMAIL.md section 4'),
  ('engage@trytruewind.com', 'cold_email', 'contacted', 'Seeded from docs/PILOT-REPLY-EMAIL.md section 4'),
  ('jb@evergrowth.io', 'cold_email', 'contacted', 'Seeded from docs/PILOT-REPLY-EMAIL.md section 4'),
  ('wdjopa@genuka.com', 'cold_email', 'contacted', 'Seeded from docs/PILOT-REPLY-EMAIL.md section 4'),
  ('wngouamo@genuka.com', 'cold_email', 'contacted', 'Seeded from docs/PILOT-REPLY-EMAIL.md section 4'),
  ('shiv@howtosaas.com', 'cold_email', 'contacted', 'Seeded from docs/PILOT-REPLY-EMAIL.md section 4'),
  ('chris@cellr.co', 'cold_email', 'contacted', 'Seeded from docs/PILOT-REPLY-EMAIL.md section 4'),
  ('founders@vector.co', 'cold_email', 'contacted', 'Seeded from docs/PILOT-REPLY-EMAIL.md section 4'),
  ('founders@vaero.co', 'cold_email', 'contacted', 'Seeded from docs/PILOT-REPLY-EMAIL.md section 4')
ON CONFLICT (email) DO NOTHING;
