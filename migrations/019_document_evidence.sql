-- Migration 019: Document Evidence v1
-- Stores uploaded policy documents, vendor SOC reports, certificates.
-- Extracts dates, control references, certification keywords.
-- Does NOT verify document authenticity.

CREATE TABLE IF NOT EXISTS document_evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  mime_type TEXT,
  file_size INT,
  content_text TEXT,
  parsed_fields JSONB DEFAULT '{}'::jsonb,
  control_id TEXT,
  framework TEXT,
  status TEXT NOT NULL DEFAULT 'uploaded',
  uploaded_by UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_doc_evidence_tenant ON document_evidence(tenant_id);