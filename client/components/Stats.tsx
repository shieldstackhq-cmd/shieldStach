"use client";

import { Reveal } from "./Reveal";

const FREE_SCANS_PER_MONTH = 1;
const OWASP_CHECKS_PER_SCAN = 10;

export function Stats() {
  return (
    <section className="rounded-[30px] bg-[#F5F3EF] px-6 py-10 text-[#0A0A0A] sm:p-10 md:p-12">
      <p className="mb-8 text-[12px] uppercase tracking-[0.25em] text-black/55">
        Built for the 1–50 person team
      </p>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-12">
        <Reveal>
          <div className="flex flex-col gap-2">
            <div className="font-display text-[clamp(4rem,7vw,6rem)] leading-none text-[#0A0A0A]">
              {FREE_SCANS_PER_MONTH}
            </div>
            <p className="mt-3 text-[11px] uppercase tracking-[0.2em] text-black/55">
              Free scan per month · no card required
            </p>
          </div>
        </Reveal>

        <Reveal delay={100}>
          <div className="flex flex-col gap-2">
            <div className="font-display text-[clamp(4rem,7vw,6rem)] leading-none text-[#0A0A0A]">
              <span className="align-top text-2xl">$</span>
              299
            </div>
            <p className="mt-3 text-[11px] uppercase tracking-[0.2em] text-black/55">
              Flat monthly · no per-seat
            </p>
          </div>
        </Reveal>

        <Reveal delay={200}>
          <div className="flex flex-col gap-2">
            <div className="font-display text-[clamp(4rem,7vw,6rem)] leading-none text-[#0A0A0A]">
              {OWASP_CHECKS_PER_SCAN}
            </div>
            <p className="mt-3 text-[11px] uppercase tracking-[0.2em] text-black/55">
              OWASP checks per scan
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}