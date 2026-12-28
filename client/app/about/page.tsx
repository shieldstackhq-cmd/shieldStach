"use client";

import { Nav } from "../../components/Nav";
import { Footer } from "../../components/Footer";

export default function AboutPage() {
  return (
    <main className="bg-[#0A0A0A] min-h-screen text-[#F5F3EF]">
      <Nav />

      <div className="container max-w-[800px] mx-auto px-6 py-24">
        <p className="uppercase text-[11px] tracking-[0.2em] text-[#A78BFA]">
          ABOUT
        </p>
        <h1 className="mt-6 font-display text-[clamp(2rem,4vw,3rem)] text-[#F5F3EF]">
          Security readiness for small SaaS teams.
        </h1>

        <p className="mt-6 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
          ShieldX is a security readiness tool built for 1–50 person SaaS startups. We run automated fetch-based OWASP checks, auto-fill security questionnaires from a template answer bank, track compliance tasks, and compute a Trust Score from evidence you already have.
        </p>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">Why we built it</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            Small SaaS teams face the same security questions as large enterprises — SOC 2 readiness, vendor questionnaires, OWASP Top 10 coverage — but with a fraction of the budget. Enterprise compliance tools cost $1,200–$1,500 per month and require dedicated security staff. We built ShieldX to give small teams the same starting point at $299 per month, with a free tier that requires no credit card.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">What we do</h2>
          <ul className="mt-3 space-y-2 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            <li>Run 10 fetch-based OWASP checks against a target URL</li>
            <li>Auto-fill security questionnaires from a template answer bank with confidence scoring</li>
            <li>Track compliance tasks for SOC 2, ISO 27001, PCI, and NIST frameworks</li>
            <li>Compute a Trust Score from scan findings, questionnaire answers, and compliance progress</li>
            <li>Deliver findings as PR comments on GitHub</li>
            <li>Provide a public Trust Center page for sharing security posture</li>
          </ul>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">What we do not claim</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            ShieldX is not a penetration test, not an audit, and not a certification. Scans are automated fetch-based checks. We do not claim SOC 2, HIPAA, or ISO 27001 certification for ourselves. A clean scan does not mean an application is secure. We are pre-audit.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">Where we are based</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            ShieldX is built by Yatich Brian. Data is stored in Neon Postgres in us-east-1. All services run on Cloudflare's edge network.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">Contact</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            founder@shieldstack.dev
          </p>
        </section>
      </div>

      <Footer />
    </main>
  );
}