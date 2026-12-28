"use client";

import { useEffect, useState } from "react";
import { Reveal } from "./Reveal";
import Link from "next/link";

export function CTA() {
  const [href, setHref] = useState("/signup");

  useEffect(() => {
    if (typeof window !== "undefined" && localStorage.getItem("token")) {
      setHref("/dashboard");
    }
  }, []);

  return (
    <section className="rounded-[30px] bg-[#0D0D12] p-6 text-[#F5F3EF] sm:p-8 md:p-10">
      <div className="grid gap-8 md:grid-cols-[1.2fr_0.8fr] md:items-end">
        <Reveal>
          <p className="mb-4 text-[12px] uppercase tracking-[0.25em] text-[#A78BFA]">
            Ready when you are
          </p>
          <h2 className="font-display text-[clamp(3.5rem,6vw,6.5rem)] leading-[0.95] tracking-[-0.03em]">
            Have a security review coming up?
          </h2>
        </Reveal>

        <Reveal delay={100}>
          <p className="mb-6 max-w-[520px] text-[17px] leading-relaxed text-white/60">
            Tell us what you're building. We reply within two working days.
          </p>
        </Reveal>

        <Reveal delay={100} className="flex flex-col md:flex-row items-center gap-4">
          <a
            href={href}
            className="rounded-full bg-[#A78BFA] px-8 py-4 text-sm font-medium text-[#0A0A0A] transition hover:bg-[#C4B5FD]"
          >
            {href === "/dashboard" ? "Get started" : "Start free"}
          </a>
          <a
            href="#product"
            className="text-[12px] uppercase tracking-[0.15em] text-black/70 underline underline-offset-4 transition hover:text-[#A78BFA]"
          >
            See live demo →
          </a>
        </Reveal>
      </div>
    </section>
  );
}