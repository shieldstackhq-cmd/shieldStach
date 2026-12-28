"use client";

import { Nav } from "../components/Nav";
import { Hero } from "../components/Hero";
import { Services } from "../components/Services";
import { Approach } from "../components/Approach";
import { Work } from "../components/Work";
import { Stats } from "../components/Stats";
import { Faq } from "../components/Faq";
import { CTA } from "../components/CTA";
import { Footer } from "../components/Footer";

export default function HomePage() {
  return (
    <main className="w-full bg-[#0A0A0A] min-h-screen">
      <div className="grid gap-2 p-2">
        <Hero />
        <Services />
        <Approach />
        <Work />
        <Stats />
        {/* Founder self-test section */}
        <section className="rounded-[30px] bg-[#0D0D12] px-5 pb-8 pt-3 text-white sm:px-8 sm:pb-10">
          <Nav />
          <div className="pt-8">
            <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-[#A78BFA]">
              How founders use ShieldX before a buyer asks
            </p>
            <h2 className="mb-6 font-display text-[clamp(2.4rem,4vw,3.2rem)] leading-[1.2] tracking-[-0.02em]">
              Three steps
            </h2>
            <ol className="space-y-4 text-white/60 text-sm">
              <li className="flex items-start gap-3">
                <span className="rounded-full bg-[#A78BFA] w-8 h-8 text-[11px] text-[#0A0A0A] flex items-center justify-center font-medium"
                >1</span>
                <div>
                  <p className="font-medium">A customer sends a questionnaire or asks for SOC 2 / HIPAA / ISO 27001</p>
                  <p className="text-white/60">The ask arrives. You don't have an answer yet.</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="rounded-full bg-[#A78BFA] w-8 h-8 text-[11px] text-[#0A0A0A] flex items-center justify-center font-medium"
                >2</span>
                <div>
                  <p className="font-medium">ShieldX scans your app, fills the questionnaire from templates, and tracks the readiness checklists for the framework they named</p>
                  <p className="text-white/60">Evidence in, not estimates.</p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="rounded-full bg-[#A78BFA] w-8 h-8 text-[11px] text-[#0A0A0A] flex items-center justify-center font-medium"
                >3</span>
                <div>
                  <p className="font-medium">Share a public Trust Center link. The customer sees your evidence — you don't send them a spreadsheet.</p>
                  <p className="text-white/60">One link, not forty emails.</p>
                </div>
              </li>
            </ol>
            <div className="mt-6">
              <a
                href="/signup"
                className="rounded-full bg-[#A78BFA] px-8 py-4 text-sm font-medium text-[#0A0A0A] transition hover:bg-[#C4B5FD]"
              >
                Start free
              </a>
            </div>
          </div>
        </section>
        <Faq />
      </div>
      <Footer />
    </main>
  );
}