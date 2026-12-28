CREATE TABLE IF NOT EXISTS questionnaire_reviews (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  question_text text not null,
  answer_text text not null,
  template_match int not null,
  status text not null default 'draft',
  reviewed_by uuid,
  reviewed_at timestamptz,
  notes text,
  created_at timestamptz default now()
);