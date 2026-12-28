"use client";

import { Nav } from "../../../components/Nav";
import { Footer } from "../../../components/Footer";
import Link from "next/link";

export default function TrustDemoPage() {
  return (
    <main className="min-h-screen w-full bg-[#0A0A0A]">
      <div className="grid gap-2 p-2">
        <section className="rounded-[30px] bg-[#0D0D12] px-5 pb-10 pt-3 text-white sm:px-8 sm:pb-14">
          <Nav />
          <div className="pt-8">
            <div className="mb-6 rounded-[22px] border border-[#A78BFA]/30 bg-[#A78BFA]/10 px-4 py-3 text-sm text-[#A78BFA]">
              Sample — this is what your Trust Center looks like
            </div>

            <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6 mt-6">
              <p className="mb-3 text-[11px] uppercase tracking-[0.2em] text-white/60">Buyer view</p>
              <p className="text-sm text-white/60 leading-relaxed">
                Buyer opens your Trust Center → sees your Trust Score, compliance coverage, approved questionnaire answers → closes the deal without a spreadsheet.
              </p>
            </div>

            <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6 sm:p-8">
              <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">Tenant</p>
              <p className="mt-1 font-display text-3xl">Acme Inc</p>
              <p className="mt-1 text-sm text-white/60">/acme</p>
            </div>

            <div className="mt-2 grid gap-2 md:grid-cols-3">
              <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
                <p className="mb-3 text-[11px] uppercase tracking-[0.2em] text-white/60">Trust Score</p>
                <p className="font-display text-5xl font-bold" style={{ color: "#34D399" }}>
                  87
                </p>
                <p className="mt-1 text-xs text-white/60">out of 100</p>
              </div>

              <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
                <p className="mb-3 text-[11px] uppercase tracking-[0.2em] text-white/60">Latest scan</p>
                <div className="flex flex-wrap gap-2 text-[11px] uppercase tracking-wider">
                  <span className="rounded-full border border-red-500/30 bg-red-500/15 px-2.5 py-1 text-red-400 font-mono">
                    Critical 0
                  </span>
                  <span className="rounded-full border border-orange-500/30 bg-orange-500/15 px-2.5 py-1 text-orange-400 font-mono">
                    High 1
                  </span>
                  <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 text-amber-400 font-mono">
                    Medium 3
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-white/60 font-mono">
                    Low 0
                  </span>
                </div>
                <p className="mt-3 text-xs text-white/60">Last verified: 2 minutes ago</p>
              </div>

              <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
                <p className="mb-3 text-[11px] uppercase tracking-[0.2em] text-white/60">Compliance</p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-white/70">SOC 2</span>
                    <span className="font-mono text-[#34D399]">92%</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-white/70">ISO 27001</span>
                    <span className="font-mono text-[#34D399]">88%</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-white/70">PCI DSS</span>
                    <span className="font-mono text-[#F59E0B]">71%</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-white/70">NIST</span>
                    <span className="font-mono text-[#34D399]">84%</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-col items-center gap-4">
              <Link
                href="/signup"
                className="rounded-full bg-[#A78BFA] px-8 py-4 text-sm font-medium text-[#0A0A0A] transition hover:bg-[#C4B5FD]"
              >
                Claim your Trust Center
              </Link>
            </div>
          </div>
        </section>
      </div>
      <Footer />
      <div className="border-t border-white/[0.08] bg-[#0A0A0A] px-5 py-4 text-center text-xs text-white/60">
        Powered by ShieldX — Get your own Trust Center at{" "}
        <Link href="https://shieldex.dev/" className="text-[#A78BFA] hover:underline">
          shieldex.dev
        </Link>
      </div>
    </main>
  );
}