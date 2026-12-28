import { Nav } from "../../components/Nav";
import { Footer } from "../../components/Footer";

export const metadata = {
  title: "Security Review Preparation Checklist",
  description: "A plain-English checklist of what enterprise security reviews typically ask for.",
};

const sections = [
  {
    title: "Identity & Access",
    items: [
      "Single sign-on (SSO) via SAML or OIDC is supported for enterprise customers.",
      "Multi-factor authentication (MFA) is enforced for all administrative accounts.",
      "Role-based access control (RBAC) limits who can view or change production data.",
      "Access reviews are performed at least annually.",
      "Offboarding removes access within 24 hours of departure.",
    ],
    auto: "ShieldX can auto-check: missing security headers on your public site. Customer responsibility: SSO, MFA, RBAC configuration.",
  },
  {
    title: "Encryption",
    items: [
      "Data at rest is encrypted (AES-256 or equivalent).",
      "Data in transit uses TLS 1.2 or higher.",
      "Backups are encrypted and stored in a separate region.",
      "Encryption keys are managed via a KMS or equivalent.",
    ],
    auto: "ShieldX can auto-check: HTTPS and HSTS headers. Customer responsibility: at-rest encryption, key management.",
  },
  {
    title: "Logging & Monitoring",
    items: [
      "Application and infrastructure logs are centralized and retained for at least 90 days.",
      "Alerts fire on authentication failures and privilege changes.",
      "An incident response runbook is documented and tested.",
    ],
    auto: "ShieldX can auto-check: basic header hygiene. Customer responsibility: logging, alerting, IR procedures.",
  },
  {
    title: "Incident Response",
    items: [
      "A written incident response plan exists and is reviewed annually.",
      "Customers are notified of breaches within 72 hours.",
      "A post-incident review process is documented.",
    ],
    auto: "ShieldX does not assess incident response. Customer responsibility.",
  },
  {
    title: "Vendor Management",
    items: [
      "Sub-processors are documented and disclosed to customers.",
      "Vendors undergo security review before onboarding.",
      "Data processing agreements (DPAs) are in place with all sub-processors.",
    ],
    auto: "ShieldX can help: vendor risk checks (public website OWASP scan). Customer responsibility: DPA execution, sub-processor disclosure.",
  },
  {
    title: "Compliance & Governance",
    items: [
      "A current SOC 2 Type II report or equivalent is available (if applicable).",
      "Privacy policy and terms of service are published.",
      "A data retention and deletion policy is documented.",
    ],
    auto: "ShieldX provides readiness checklists (SOC 2, GDPR, HIPAA) — not audits or certifications.",
  },
];

export default function SecurityReviewChecklistPage() {
  return (
    <main className="min-h-screen w-full bg-[#0A0A0A]">
      <div className="grid gap-2 p-2">
        <section className="rounded-[30px] bg-[#0D0D12] px-5 pb-10 pt-3 text-white sm:px-8 sm:pb-14">
          <Nav />

          <div className="pt-8">
            <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-[#A78BFA]">Security Review Preparation</p>
            <h1 className="mb-4 font-display text-[clamp(2.2rem,4.2vw,3.6rem)] leading-[1.02] tracking-[-0.02em]">
              Enterprise security review checklist
            </h1>
            <p className="mb-8 max-w-[60ch] text-[15px] leading-relaxed text-white/60">
              A plain-English checklist of what enterprise security reviews typically ask for. Grouped by category. Note what ShieldX can auto-check versus what is your responsibility.
            </p>

            <div className="space-y-6">
              {sections.map((sec) => (
                <div key={sec.title} className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
                  <h2 className="mb-3 font-display text-xl">{sec.title}</h2>
                  <ul className="mb-4 space-y-2 text-sm text-white/70">
                    {sec.items.map((it, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-[#A78BFA]">•</span>
                        <span>{it}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-white/60 italic">{sec.auto}</p>
                </div>
              ))}
            </div>

            <p className="mt-8 text-xs leading-relaxed text-white/60">
              This is a marketing and documentation artifact. It is not a product claim or an audit. ShieldX does not certify SOC 2, HIPAA, GDPR, or ISO 27001.
            </p>
          </div>
        </section>
      </div>
      <Footer />
    </main>
  );
}
