"use client";

import { Nav } from "../../components/Nav";
import { Footer } from "../../components/Footer";

export default function DocsPage() {
  return (
    <main className="min-h-screen w-full bg-[#0A0A0A]">
      <div className="grid gap-2 p-2">
        <section className="rounded-[30px] bg-[#0D0D12] px-5 pb-10 pt-3 text-white sm:px-8 sm:pb-14">
          <Nav />

          <div className="gap-10 pt-8 lg:grid lg:grid-cols-[220px_1fr]">
            <aside className="sticky top-4 hidden h-fit lg:block">
              <nav className="flex flex-col gap-3 text-sm text-white/60">
                <a href="#quickstart" className="transition hover:text-white">Quick start</a>
                <a href="#api" className="transition hover:text-white">API reference</a>
                <a href="#sdks" className="transition hover:text-white">SDKs</a>
              </nav>
            </aside>

            <div>
              <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-[#A78BFA]">
                DOCUMENTATION
              </p>
              <h1 className="mb-6 font-display text-[clamp(2.4rem,4.5vw,4rem)] leading-[1.0] tracking-[-0.02em]">
                Docs &amp; API reference.
              </h1>
              <p className="mb-12 max-w-[52ch] text-[16px] leading-relaxed text-white/60">
                Find integration guides, API endpoints, and authentication details.
              </p>

              <div id="quickstart" className="mb-12 rounded-[22px] border border-white/10 bg-[#14141A] p-6 sm:p-8">
                <h2 className="mb-4 font-display text-3xl md:text-4xl">Quick start</h2>
                <p className="mb-6 text-[15px] text-white/60">
                  Get your first scan running in under 2 minutes.
                </p>
                <ol className="list-inside list-decimal space-y-3 text-white/70">
                  <li>Create an account and copy your token</li>
                  <li>Run a scan from the dashboard or with the CLI</li>
                  <li>Review findings and evidence in the dashboard</li>
                </ol>
              </div>

              <div id="api" className="mb-12 rounded-[22px] border border-white/10 bg-[#14141A] p-6 sm:p-8">
                <h2 className="mb-4 font-display text-3xl md:text-4xl">API reference</h2>
                <p className="mb-6 text-[15px] text-white/60">
                  Programmatic access to scan results and reports.
                </p>
                <div className="rounded-2xl border border-white/10 bg-[#0A0A0A] p-5 font-mono text-[13px] text-white/80">
                  <span className="mb-2 block text-[#A78BFA]">GET /api/scans</span>
                  <span className="block text-white/55">List all scans</span>
                </div>
              </div>

              <div className="mb-12 rounded-[22px] border border-white/10 bg-[#14141A] p-6 sm:p-8">
                <h2 className="mb-4 font-display text-3xl md:text-4xl">Self-test vs. buyer-share</h2>
                <p className="mb-4 text-[15px] text-white/60">
                  ShieldX serves two directions:
                </p>
                <ul className="space-y-2 text-white/70">
                  <li><strong>Self-test</strong>: private dashboard, free tier 1 scan/month, no card. Test your own app before a buyer asks.</li>
                  <li><strong>Buyer-share</strong>: public Trust Center, Starter+ plan, share link. Prove your security to buyers after you're ready.</li>
                </ul>
              </div>

              <div id="sdks" className="rounded-[22px] border border-white/10 bg-[#14141A] p-6 sm:p-8">
                <h2 className="mb-4 font-display text-3xl md:text-4xl">SDKs</h2>
                <p className="mb-6 text-[15px] text-white/60">
                  A CLI is available. It runs scans and can post findings as a PR comment.
                </p>
                <div className="flex flex-wrap gap-3">
                  <span className="rounded-full bg-white/10 px-4 py-1.5 text-xs uppercase tracking-wider text-white/75">CLI (Node.js)</span>
                </div>
                <p className="mt-6 text-[13px] leading-relaxed text-white/60">
                  Scans are automated checks and do not constitute a penetration test or a complete security assessment.
                </p>
              </div>

              <div className="mb-12 rounded-[22px] border border-white/10 bg-[#14141A] p-6 sm:p-8">
                <h2 className="mb-4 font-display text-3xl md:text-4xl">AI Inventory v1</h2>
                <p className="mb-4 text-[15px] text-white/60">
                  AI Inventory v1 is a structured inventory, not an AI security assessment. Record AI providers, models, data classes, human review, and agent permissions. It does not assess the model itself, prompt injection risk, or provider security.
                </p>
              </div>

              <div className="mb-12 rounded-[22px] border border-white/10 bg-[#14141A] p-6 sm:p-8">
                <h2 className="mb-4 font-display text-3xl md:text-4xl">Trust Passport</h2>
                <p className="mb-4 text-[15px] text-white/60">
                  The Trust Passport is a printable summary of the data ShieldX stores for that tenant. It is not a compliance certificate.
                </p>
              </div>

              <div className="mb-12 rounded-[22px] border border-white/10 bg-[#14141A] p-6 sm:p-8">
                <h2 className="mb-4 font-display text-3xl md:text-4xl">Share Links</h2>
                <p className="mb-4 text-[15px] text-white/60">
                  Share Links let a tenant send a read-only review package to a buyer for up to 30 days. The buyer sees approved questionnaire answers, scan summary, compliance coverage, and AI inventory. The tenant can revoke at any time. All views are logged with IP and user agent. ShieldX does not verify the truth of the answers.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
      <Footer />
    </main>
  );
}
