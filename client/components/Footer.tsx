"use client";

import Link from "next/link";

export function Footer() {
  return (
    <footer className="px-2 pb-2">
      <div className="rounded-[30px] bg-[#0D0D12] px-5 pb-8 pt-10 text-white sm:px-8 sm:pt-14">
        <div className="mb-12 grid grid-cols-1 gap-12 md:grid-cols-4">
          <div>
            <p className="mb-4 font-display text-2xl">
              Shield<span className="italic text-[#A78BFA]">X</span>
            </p>
            <p className="max-w-[40ch] text-sm text-white/60">
              Security + compliance for 1–50 person SaaS startups.
            </p>
          </div>

          <div>
            <p className="mb-4 text-[11px] uppercase tracking-[0.25em] text-white/60">Product</p>
            <ul className="space-y-2 text-sm text-white/60">
              <li><a href="#product" className="transition hover:text-white">Scan</a></li>
              <li><a href="#questionnaire" className="transition hover:text-white">Questionnaire</a></li>
              <li><a href="#faq" className="transition hover:text-white">FAQ</a></li>
              <li><a href="/pricing" className="transition hover:text-white">Pricing</a></li>
            </ul>
          </div>

          <div>
            <p className="mb-4 text-[11px] uppercase tracking-[0.25em] text-white/60">Company</p>
            <ul className="space-y-2 text-sm text-white/60">
              <li><a href="/about" className="transition hover:text-white">About</a></li>
              <li><a href="/docs" className="transition hover:text-white">Docs</a></li>
              <li><a href="/security" className="transition hover:text-white">Security</a></li>
              <li><a href="/security/pentest" className="transition hover:text-white">Pentest</a></li>
              <li><a href="/trust" className="transition hover:text-white">Trust Center</a></li>
              <li><a href="mailto:founder@shieldx.dev" className="transition hover:text-white">Contact</a></li>
            </ul>
          </div>

          <div>
            <p className="mb-4 text-[11px] uppercase tracking-[0.25em] text-white/60">Legal</p>
            <ul className="space-y-2 text-sm text-white/60">
              <li><Link href="/privacy" className="transition hover:text-white">Privacy</Link></li>
              <li><Link href="/terms" className="transition hover:text-white">Terms</Link></li>
              <li><Link href="/refunds" className="transition hover:text-white">Refunds</Link></li>
              <li><Link href="/dpa" className="transition hover:text-white">DPA</Link></li>
            </ul>
          </div>
        </div>

        <p className="mb-4 max-w-[70ch] border-t border-white/[0.08] pt-6 text-xs leading-relaxed text-white/60">
          Scans are automated checks and do not constitute a penetration test or a complete security assessment. ShieldX is pre-audit and does not claim SOC 2, HIPAA, or ISO 27001 certification for itself.
        </p>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-white/[0.08] pt-6 md:flex-row">
          <p className="text-xs text-white/60">© 2026 ShieldX. Built by Yatich Brian.</p>
        </div>
      </div>
    </footer>
  );
}