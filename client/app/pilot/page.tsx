import Link from "next/link";
import { Footer } from "../../components/Footer";

const included = [
  {
    title: "Run the scan yourself",
    description:
      "10 fetch-based OWASP checks on your app. Findings with severity, endpoint, and a one-line fix. No buyer required.",
  },
  {
    title: "Answer the questionnaire",
    description:
      "Paste the customer's questions, get template answers with a match score, approve each one before you send it.",
    tag: "AI-assisted",
    tagTitle:
      "AI-assisted answers use ShieldX's built-in templates and the AI provider configured for your workspace. You review and approve every answer before sending it.",
  },
  {
    title: "Share a Trust Center with your buyer",
    description:
      "One public link with your Trust Score, compliance coverage, and approved answers. The buyer opens the link instead of receiving a spreadsheet.",
  },
  {
    title: "Give your auditor a read-only room",
    description:
      "Invite an auditor by email with a 90-day read-only role. They see approved answers, compliance task evidence, and scan findings — no edit access, no billing, no team changes.",
    tag: "Read-only auditor room",
  },
  {
    title: "Keep the readiness checklists",
    description:
      "SOC 2, HIPAA, GDPR, ISO 27001, PCI DSS, and NIST CSF in one checklist. Evidence links to scan findings.",
  },
];

const steps = [
  "Start free pilot. Sign up with your work email. The pilot activates on the Growth plan for 30 days, no card.",
  "Run the scan on your own app. See where you stand before a buyer asks.",
  "Publish a Trust Center and share the link with your buyer. They open it instead of a spreadsheet.",
  "Invite your auditor. They get a 90-day read-only view of your evidence.",
];

const required = [
  "One 15-minute feedback call at day 7, day 14, or day 30 (you pick one).",
  "Optional: a two-line quote about what the scan or Trust Center found if it was useful.",
];

const aiDisclosure =
  "AI-assisted answers use ShieldX's built-in templates and the AI provider configured for your workspace. You review and approve every answer before sending it.";

export default function PilotPage() {
  return (
    <main className="min-h-screen w-full bg-[#0A0A0A]">
      <div className="grid gap-2 p-2">
        <section className="rounded-[30px] bg-[#0D0D12] px-5 pb-10 pt-3 text-white sm:px-8 sm:pb-14">
          <header className="relative z-30 flex h-14 items-center justify-between gap-4">
            <Link href="/" className="font-display text-xl tracking-tight text-[#F5F3EF]">
              Shield<span className="text-[#A78BFA] italic">X</span>
            </Link>
            <Link
              href="/login"
              className="text-[12px] uppercase tracking-wider text-white/70 transition hover:text-white"
            >
              Sign in
            </Link>
          </header>

          <div className="mx-auto max-w-[860px] pt-8">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA]">
                FREE PILOT — 30 DAYS
              </p>
              <span className="rounded-full border border-[#A78BFA]/40 bg-[#A78BFA]/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.2em] text-[#A78BFA]">
                Founder&apos;s Gift
              </span>
            </div>
            <h1 className="mb-5 max-w-[20ch] font-display text-[clamp(2.4rem,5vw,4rem)] leading-[1.05] tracking-[-0.02em]">
              Try ShieldX Growth for 30 days. No card. One honest call at the end.
            </h1>
            <p className="max-w-[68ch] text-[15px] leading-relaxed text-[#A1A1AA]">
              For 1–50 person SaaS teams — and the auditors they hire. Run a 10-check scan on your own
              app, answer a customer&apos;s security questionnaire from templates, publish a Trust Center
              your buyer opens instead of a spreadsheet, and invite your auditor to a read-only evidence
              room.
            </p>

            <section className="mt-12" aria-labelledby="pilot-included">
              <h2 id="pilot-included" className="mb-5 text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">
                What you get
              </h2>
              <div className="grid gap-2 md:grid-cols-2">
                {included.map((item) => (
                  <div
                    key={item.title}
                    className="rounded-[22px] border border-white/10 bg-[#14141A] p-6"
                  >
                    {"tag" in item && item.tag && (
                      <span
                        className={`mb-2 inline-block text-[10px] uppercase tracking-[0.18em] text-[#A78BFA] ${
                          "tagTitle" in item && item.tagTitle
                            ? "cursor-help underline decoration-dotted decoration-[#A78BFA]/60 underline-offset-4"
                            : ""
                        }`}
                        title={"tagTitle" in item ? item.tagTitle : undefined}
                      >
                        {item.tag}
                      </span>
                    )}
                    <h3 className="mb-2 text-[15px] font-medium text-[#FAFAFA]">{item.title}</h3>
                    <p className="text-sm leading-relaxed text-[#A1A1AA]">{item.description}</p>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-xs leading-relaxed text-[#A1A1AA]">
                Also included: unlimited scans, unlimited tenants, share links, team roles + invites, and
                reports. Founder admin visibility is not included.
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">{aiDisclosure}</p>
            </section>

            <section className="mt-12" aria-labelledby="pilot-steps">
              <h2 id="pilot-steps" className="mb-5 text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">
                How it works
              </h2>
              <ol className="space-y-4">
                {steps.map((step, index) => (
                  <li key={step} className="flex items-start gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#A78BFA] text-[11px] font-medium text-[#0A0A0A]">
                      {index + 1}
                    </span>
                    <p className="pt-1 text-sm leading-relaxed text-[#FAFAFA]">{step}</p>
                  </li>
                ))}
              </ol>
            </section>

            <section className="mt-12" aria-labelledby="pilot-required">
              <h2 id="pilot-required" className="mb-5 text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">
                What is required from you
              </h2>
              <ul className="space-y-3">
                {required.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm leading-relaxed text-[#FAFAFA]">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A78BFA]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-[#A1A1AA]">
                Your auditor gets read-only evidence access for 90 days. You can revoke access from Team
                at any time.
              </p>
            </section>

            <div className="mt-10 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <Link
                href="/signup?pilot=1"
                className="rounded-full bg-[#A78BFA] px-8 py-4 text-sm font-medium text-[#0A0A0A] transition hover:bg-[#C4B5FD]"
              >
                Start free pilot
              </Link>
              <Link
                href="/trust/demo"
                className="text-sm text-[#A1A1AA] underline-offset-4 transition hover:text-white hover:underline"
              >
                See a sample Trust Center →
              </Link>
              <Link
                href="/pilot/auditor-demo"
                className="text-sm text-[#A1A1AA] underline-offset-4 transition hover:text-white hover:underline"
              >
                See what an auditor sees →
              </Link>
            </div>

            <div className="mt-10 max-w-[72ch] border-t border-white/[0.08] pt-6 text-xs leading-relaxed text-[#A1A1AA]">
              <p>
                The pilot is not a security audit or a certification. It does not replace a penetration
                test. It does not guarantee SOC 2 compliance. See{" "}
                <Link href="/security/pentest" className="text-[#A78BFA] underline-offset-4 hover:underline">
                  /security/pentest
                </Link>{" "}
                for our own self-pentest findings.
              </p>
              <p className="mt-3">
                The auditor read-only room is evidence access, not an audit. ShieldX does not perform
                audits and does not issue SOC 2 or ISO 27001 opinions. An auditor must still be engaged
                independently.
              </p>
            </div>
          </div>
        </section>
      </div>
      <Footer />
    </main>
  );
}
