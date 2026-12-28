// Types for ShieldX dashboard

export interface Finding {
  severity: "critical" | "high" | "medium" | "low";
  owasp_category: string; // A01..A10
  endpoint: string;
  fix_suggestion: string;
  confirmed?: boolean;
}

export interface Scan {
  id: string;
  targetUrl: string;
  status: "pending" | "complete" | "partial";
  score?: string;
  findings?: Finding[];
  completedAt?: string;
}

export interface QuestionnaireAnswer {
  question_text: string;
  answer_text: string;
  confidence_score: number;
  framework: "soc2" | "gdpr" | "hipaa";
  source: "template";
  created_at: string;
}

export interface ComplianceTask {
  id: string;
  framework: "soc2" | "gdpr" | "hipaa";
  task_name: string;
  status: "todo" | "in_progress" | "done";
  evidence_url?: string;
  updated_at?: string;
}

export interface User {
  id: string;
  email: string;
  tenantId: string;
  role: string;
}

export interface Tenant {
  id: string;
  name: string;
  plan: "free" | "pro" | "enterprise";
}