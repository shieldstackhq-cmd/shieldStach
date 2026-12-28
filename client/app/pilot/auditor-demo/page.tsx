import Link from "next/link";
import { Footer } from "../../../components/Footer";

const coverage = [
  { label: "SOC 2", value: 92 },
  { label: "ISO 27001", value: 88 },
  { label: "HIPAA", value: 84 },
  { label: "GDPR", value: 81 },
  { label: "PCI DSS", value: 71 },
  { label: "NIST CSF", value: 78 },
];

const approvedAnswers = [
  {
    question: "Do you encrypt customer data at rest and in transit?",
    status: "Approved",
  },
  {
    question: "Do you run automated security checks on your application?",
    status: "Approved",
  },
  {
    question: "Do you review who can access production systems?",
    status: "Approved",
  },
];

const recentScans = [
  { target: "app.example.com", date: "Dec 26, 2026", findings: "1 high · 3 medium" },
  { target: "api.example.com", date: "Dec 18, 2026", findings: "0 critical · 2 low" },
];

export default function AuditorDemoPage() {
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

          <div className="mx-auto max-w-[920px] pt-8">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA]">AUDITOR VIEW — SAMPLE</p>
              <span className="rounded-full border border-[#A78BFA]/40 bg-[#A78BFA]/10 px-2.5 py-1 text-[10px] uppercase tracking-[0.2em] text-[#A78BFA]">
                Founder&apos;s Gift
              </span>
            </div>

            <div className="mb-8 rounded-[22px] border border-[#A78BFA]/30 bg-[#A78BFA]/10 px-5 py-4 text-sm leading-relaxed text-[#FAFAFA]">
              This is what your auditor sees. Read-only. Scoped to your tenant. Expires in 90 days.
            </div>

            <div className="grid gap-2 md:grid-cols-3">
              <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
                <p className="mb-3 text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">Trust Score</p>
                <p className="font-mono text-5xl text-[#FAFAFA]">87</p>
                <p className="mt-1 text-xs text-[#A1A1AA]">out of 100</p>
              </div>
              <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6 md:col-span-2">
                <p className="mb-3 text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">Compliance coverage</p>
                <div className="space-y-3">
                  {coverage.map((item) => (
                    <div key={item.label}>
                      <div className="mb-1 flex items-center justify-between text-sm">
                        <span className="text-[#FAFAFA]">{item.label}</span>
                        <span className="font-mono text-[#A78BFA]">{item.value}%</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-[#A78BFA]"
                          style={{ width: `${item.value}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-2 grid gap-2 md:grid-cols-2">
              <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
                <p className="mb-3 text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">
                  Approved questionnaire answers (3)
                </p>
                <ul className="space-y-3">
                  {approvedAnswers.map((item) => (
                    <li key={item.question} className="border-b border-white/10 pb-3 last:border-0 last:pb-0">
                      <p className="text-sm text-[#FAFAFA]">{item.question}</p>
                      <p className="mt-1 text-[11px] uppercase tracking-widest text-[#A78BFA]">{item.status}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
                <p className="mb-3 text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">Recent scans (2)</p>
                <div className="space-y-3">
                  {recentScans.map((scan) => (
                    <div key={scan.target} className="border-b border-white/10 pb-3 last:border-0 last:pb-0">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-mono text-sm text-[#FAFAFA]">{scan.target}</span>
                        <span className="text-[11px] text-[#A1A1AA]">{scan.date}</span>
                      </div>
                      <p className="mt-1 text-xs text-[#A1A1AA]">Findings: {scan.findings}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <button
                type="button"
                disabled
                title="Sample only"
                className="cursor-not-allowed rounded-full border border-white/15 px-5 py-2.5 text-sm text-[#A1A1AA] opacity-70"
              >
                Export CSV (sample)
              </button>
              <Link
                href="/signup?pilot=1"
                className="rounded-full bg-[#A78BFA] px-8 py-4 text-sm font-medium text-[#0A0A0A] transition hover:bg-[#C4B5FD]"
              >
                Start free pilot — invite your auditor
              </Link>
            </div>

            <p className="mt-10 max-w-[72ch] border-t border-white/[0.08] pt-6 text-xs leading-relaxed text-[#A1A1AA]">
              This sample is a read-only evidence view for the auditor you hire. It is not an audit and
              does not issue SOC 2 or ISO 27001 opinions.
            </p>
          </div>
        </section>
      </div>
      <Footer />
    </main>
  );
}
