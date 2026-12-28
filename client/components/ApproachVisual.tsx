"use client";

import Image from "next/image";

export function ApproachVisual() {
  return (
    <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-[22px] border border-white/10 bg-[#0A0A0A]">
      <Image
        src="/images/approach.webp"
        alt="Glass shield with violet orbital network lines"
        fill
        sizes="(min-width: 1024px) 45vw, 100vw"
        className="object-cover transition duration-700 group-hover:scale-[1.03]"
      />

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/10 to-transparent" />

      <div className="absolute bottom-6 left-6 text-[10px] uppercase tracking-[0.2em] text-white/65">
        10 OWASP CHECKS · TENANT ISOLATION · ON-DEMAND SCAN EVIDENCE
      </div>
    </div>
  );
}
