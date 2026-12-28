"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Nav } from "./Nav";
import { HeroScanner } from "./HeroScanner";

export function Hero() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <section className="relative flex min-h-[100svh] flex-col overflow-hidden rounded-[30px] bg-[#0D0D12] px-5 pb-8 pt-24 sm:px-8 sm:pt-8 lg:pb-12">
      {/* Subtle radial glow + hairline grid background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(167,139,250,0.18), transparent 70%), linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 80px 80px, 80px 80px",
        }}
      />
      <Nav />

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center gap-10 pt-8 text-center">
        <p
          className={`text-[13px] uppercase tracking-[0.25em] text-[#A78BFA] transition-all duration-500 ease-out ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
          style={{ transitionDelay: "0ms" }}
        >
          TURN SECURITY INTO YOUR UNFAIR ADVANTAGE
        </p>

        <h1
          className={`font-display text-[clamp(2.5rem,6vw,6rem)] leading-[1.0] tracking-[-0.02em] text-[#F5F3EF] transition-all duration-500 ease-out ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
          style={{ transitionDelay: "100ms" }}
        >
          Look like a Fortune 500 company before your buyer even opens the attachment.
        </h1>

        <p
          className={`max-w-[520px] text-[15px] leading-relaxed text-white/60 transition-all duration-500 ease-out ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
          style={{ transitionDelay: "200ms" }}
        >
          Stop scrambling through old docs every time an enterprise buyer asks for security proof. ShieldX pulls verified answers, scans your app for real-time evidence, and hands you a bulletproof Trust Center link that makes procurement say yes on the spot.
        </p>

        <div
          className={`flex items-center gap-6 transition-all duration-500 ease-out ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
          style={{ transitionDelay: "300ms" }}
        >
          <Link
            href="/signup"
            className="rounded-full bg-[#A78BFA] px-8 py-4 text-sm font-medium text-[#0A0A0A] transition hover:bg-[#C4B5FD]"
          >
            Build Your Trust Center Free
          </Link>
          <Link
            href="/trust/demo"
            className="text-sm text-white/60 transition hover:text-white/90"
          >
            See a sample Trust Center
          </Link>
          <span className="text-[11px] uppercase tracking-[0.2em] text-white/60">
            1 free scan/month. No card.
          </span>
        </div>

        <div
          className={`w-full max-w-[860px] transition-all duration-500 ease-out ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
          style={{ transitionDelay: "400ms" }}
        >
          <HeroScanner />
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="relative z-10 flex justify-center pb-4">
        <div className="flex flex-col items-center gap-2 text-white/60">
          <span className="text-[10px] uppercase tracking-[0.25em]">Scroll</span>
          <div className="h-8 w-px bg-gradient-to-b from-white/40 to-transparent" />
        </div>
      </div>
    </section>
  );
}