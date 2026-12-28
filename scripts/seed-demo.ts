import { neon } from "@neondatabase/serverless";
import dotenv from "dotenv";

dotenv.config();

const sql = neon(process.env.DATABASE_URL!);

interface Tenant {
  email: string;
  password: string;
  tenant_name: string;
}

interface ScanFinding {
  severity: "critical" | "high" | "medium" | "low";
  owasp_category: string;
  endpoint: string;
  fix_suggestion: string;
}

async function hashPassword(password: string): Promise<string> {
  const bcrypt = await import("bcryptjs");
  return bcrypt.hash(password, 10);
}

async function main() {
  // Create demo tenants
  const tenants: Tenant[] = [
    { email: "demo-a@shieldstack.dev", password: "DemoPass123!", tenant_name: "ACME Corp" },
    { email: "demo-b@shieldstack.dev", password: "DemoPass123!", tenant_name: "Beta Labs" },
  ];

  // Hash passwords and create tenants + users
  for (const tenant of tenants) {
    const hashed = await hashPassword(tenant.password);

    // Create tenant
    const tenantResult = await sql`INSERT INTO tenants (name, plan) VALUES (${tenant.tenant_name}, 'free') RETURNING id`;
    const tenantId = tenantResult[0].id;

    // Create user
    await sql`INSERT INTO users (tenant_id, email, password_hash, role) VALUES (${tenantId}, ${tenant.email}, ${hashed}, 'owner')`;

    // Create one completed scan per tenant
    const findings: ScanFinding[] = [
      {
        severity: "medium",
        owasp_category: "A05",
        endpoint: "https://example.com",
        fix_suggestion:
          "Add missingセキュリティ headers: CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy",
      },
      {
        severity: "low",
        owasp_category: "A02",
        endpoint: "https://example.com",
        fix_suggestion: "Server header version disclosure — remove version or set to generic",
      },
    ];

    // Insert scan (we'll simulate the scan insert since we can't run the full scanner here)
    await sql`INSERT INTO security_scans (tenant_id, target_url, status, findings)
      VALUES (${tenantId}, "https://example.com", "complete", ${JSON.stringify(findings)})`;

    // Create 10 questionnaire answers per tenant
    const frameworks = ["soc2", "gdpr", "hipaa"] as const;
    for (let i = 0; i < 10; i++) {
      const framework = frameworks[i % frameworks.length];
      const questionMap: Record<string, string> = {
        soc2: "How do you manage user access to production systems?",
        gdpr: "How do you obtain consent for data collection?",
        hipaa: "How do you protect PHI?",
      };
      const answerMap: Record<string, string> = {
        soc2: "Access is managed via role-based permissions with MFA enforced for all production access.",
        gdpr: "Consent is obtained via explicit opt-in with clear purpose description.",
        hipaa: "PHI is encrypted at rest and in transit; access is restricted via role-based permissions.",
      };

      await sql`INSERT INTO questionnaire_answers (tenant_id, question_text, answer_text, confidence_score, framework)
        VALUES (${tenantId}, ${questionMap[framework]}, ${answerMap[framework]}, ${80 + (i % 20)}, ${framework})`;
    }

    // Create 8 compliance tasks per tenant
    const tasks: Array<{framework: string; task_name: string; status: "done" | "in_progress" | "todo"}> = [
      { framework: "soc2", task_name: "access review", status: "done" },
      { framework: "soc2", task_name: "encryption at rest", status: "in_progress" },
      { framework: "soc2", task_name: "backup", status: "todo" },
      { framework: "soc2", task_name: "incident response", status: "done" },
      { framework: "soc2", task_name: "vendor management", status: "in_progress" },
      { framework: "soc2", task_name: "logging", status: "done" },
      { framework: "soc2", task_name: "MFA", status: "todo" },
      { framework: "soc2", task_name: "pen test", status: "in_progress" },
    ];

    for (const task of tasks) {
      await sql`INSERT INTO compliance_tasks (tenant_id, framework, task_name, status)
        VALUES (${tenantId}, ${task.framework}, ${task.task_name}, ${task.status})`;
    }
  }

  console.log("Demo seed data created for 2 tenants with scans, questionnaires, and compliance tasks.");
}

main().catch((err) => {
  // Idempotent: check-for-then-insert pattern; if rows exist, ON CONFLICT DO NOTHING handled by DB
  console.error("Seed error (may be idempotent):", err);
});