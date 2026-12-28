-- Migration 007: Compliance evidence automation

ALTER TABLE compliance_tasks ADD COLUMN IF NOT EXISTS evidence_type text;
ALTER TABLE compliance_tasks ADD COLUMN IF NOT EXISTS evidence_id uuid;
ALTER TABLE compliance_tasks ADD COLUMN IF NOT EXISTS auto_collected boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS control_finding_map (
  framework text NOT NULL,
  control_id text NOT NULL,
  owasp_category text NOT NULL,
  PRIMARY KEY (framework, control_id, owasp_category)
);

INSERT INTO control_finding_map (framework, control_id, owasp_category) VALUES
  ('soc2', 'CC6.1', 'A01'),
  ('soc2', 'CC6.6', 'A05'),
  ('soc2', 'CC7.1', 'A03'),
  ('soc2', 'CC7.2', 'A09'),
  ('iso27001', 'A.8.1', 'A06'),
  ('iso27001', 'A.12.6', 'A03'),
  ('iso27001', 'A.14.1', 'A02'),
  ('pci', '6.5.1', 'A03'),
  ('pci', '4.1', 'A02'),
  ('nist', 'PR.AC', 'A01'),
  ('nist', 'PR.DS', 'A02'),
  ('nist', 'DE.CM', 'A09')
ON CONFLICT DO NOTHING;