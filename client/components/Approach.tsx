"use client";

import { Reveal } from "./Reveal";
import { ApproachVisual } from "./ApproachVisual";

export function Approach() {
  const items = [
    { num: "01", title: "Isolation first", desc: "Every SQL query is required to filter tenant_id from the JWT; a guard throws if tenantId is missing." },
    { num: "02", title: "Evidence over claims", desc: "Every finding ships with severity, endpoint, and a one-line fix." },
    { num: "03", title: "PR-native delivery", desc: "Findings land in the developer's PR, not a dashboard tab." },
    { num: "04", title: "Template match scored", desc: "Template answers carry a 0-100 template match score. Source is always template." },
  ];

  return (
    <section className="rounded-[30px] bg-[#0D0D12] p-6 text-white sm:p-8 md:p-10">
      <div className="grid items-start gap-10 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
        <div className="lg:sticky lg:top-24">
          <p className="mb-4 text-[12px] uppercase tracking-[0.25em] text-[#A78BFA]">
            Approach
          </p>
          <h2 className="mb-6 font-display text-[clamp(2.5rem,5vw,5rem)] leading-[1.0] tracking-[-0.03em]">
            Four habits that shape every scan.
          </h2>
          <div className="max-w-[360px]">
            <ApproachVisual />
          </div>
        </div>

        <div className="flex flex-col gap-0">
          {items.map((item, i) => (
            <Reveal key={item.num} delay={i * 100}>
              <div className="border-t border-white/[0.08] py-8">
                <div className="flex items-start gap-6">
                  <span className="font-display text-[clamp(3rem,4vw,4.5rem)] leading-none text-[#A78BFA]/40">
                    {item.num}
                  </span>
                  <div className="pt-2">
                    <h3 className="mb-2 text-[20px] font-semibold text-white">
                      {item.title}
                    </h3>
                    <p className="text-[15px] leading-relaxed text-white/55">
                      {item.desc}
                    </p>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}