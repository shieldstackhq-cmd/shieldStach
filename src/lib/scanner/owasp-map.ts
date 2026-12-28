export type Finding = {
  severity: "critical" | "high" | "medium" | "low";
  owasp_category: string;
  endpoint: string;
  evidence: string;
  fix_suggestion: string;
  confirmed: boolean;
};

export const OWASP_MAP: Record<string, { name: string; fix: string }> = {
  A01: { name: "Broken Access Control", fix: "Restrict endpoint with auth middleware and return 403 for unauthorized." },
  A02: { name: "Cryptographic Failures", fix: "Enforce HTTPS with HSTS; remove version info from Server header." },
  A03: { name: "Injection", fix: "Use parameterized queries and output encoding." },
  A04: { name: "Insecure Design", fix: "Validate all input; enforce rate limiting." },
  A05: { name: "Security Misconfiguration", fix: "Add missing security headers." },
  A06: { name: "Vulnerable and Outdated Components", fix: "Remove public manifest files or restrict access." },
  A07: { name: "Identification and Authentication Failures", fix: "Set HttpOnly and Secure on cookies; add rate limiting." },
  A08: { name: "Software and Data Integrity Failures", fix: "Verify integrity of dependencies and updates." },
  A09: { name: "Security Logging and Monitoring Failures", fix: "Disable debug endpoints in production." },
  A10: { name: "Server-Side Request Forgery", fix: "Validate and restrict outbound requests." },
};

export function getFixSuggestion(category: string): string {
  return OWASP_MAP[category]?.fix || "Review and remediate the finding.";
}
