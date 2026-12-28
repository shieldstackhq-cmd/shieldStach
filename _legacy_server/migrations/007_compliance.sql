-- Migration 007: Compliance evidence automation

-- Extend compliance_tasks with evidence tracking
ALTER TABLE compliance_tasks ADD COLUMN IF NOT EXISTS evidence_type TEXT;
ALTER TABLE compliance_tasks ADD COLUMN IF NOT EXISTS evidence_id UUID;
ALTER TABLE compliance_tasks ADD COLUMN IF NOT EXISTS auto_collected BOOLEAN DEFAULT false;

-- Add control_finding_map table seeded with framework mappings
CREATE TABLE IF NOT EXISTS control_finding_map (
  id SERIAL PRIMARY KEY,
  framework TEXT NOT NULL,
  control_id TEXT NOT NULL,
  owasp_category TEXT NOT NULL,
  task_name TEXT NOT NULL
);

-- Seed SOC 2, ISO 27001, NIST CSF mappings
INSERT INTO control_finding_map (framework, control_id, owasp_category, task_name) VALUES
-- SOC 2 CC6/CC7
('SOC2', 'CC6', 'A01', 'Access Control Review'),
('SOC2', 'CC6', 'A07', 'Authentication Review'),
('SOC2', 'CC7', 'A02', 'Cryptographic Controls'),
('SOC2', 'CC7', 'A05', 'Security Misconfiguration'),
-- ISO 27001
('ISO27001', 'A.8.1.1', 'A05', 'Asset Management'),
('ISO27001', 'A.12.1.1', 'A01', 'Boundary Protection'),
('ISO27001', 'A.12.4.1', 'A08', 'Secure Development'),
-- NIST CSF
('NIST-CSF', 'ID.RA', 'A08', 'Vulnerability Detection'),
('NIST-CSF', 'PR.AC', 'A01', 'Access Control'),
('NIST-CSF', 'DE.AE', 'A09', 'Event Logging');