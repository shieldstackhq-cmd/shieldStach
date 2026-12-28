"use client";

import { getToken } from "../lib/auth-client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { label: "PRODUCT", href: "/#product" },
  { label: "PRICING", href: "/pricing" },
  { label: "DOCS", href: "/docs" },
  { label: "SECURITY", href: "/security" },
];

export function Nav() {
  const [openPath, setOpenPath] = useState<string | null>(null);
  const pathname = usePathname();
  const open = openPath === pathname;
  const hasToken = useSyncExternalStore(
    () => () => {},
    () => Boolean(getToken()),
    () => false
  );
  const ctaHref = hasToken ? "/dashboard" : "/signup";

  return (
    <header className="relative z-30 flex h-14 items-center justify-between gap-4">
      <Link href="/" className="font-display text-xl tracking-tight text-[#F5F3EF]">
        Shield<span className="text-[#A78BFA] italic">X</span>
      </Link>

      <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
        {links.map((l) => (
          <Link
            key={l.label}
            href={l.href}
            className="text-[12px] uppercase tracking-wider text-white/70 transition hover:text-white"
          >
            {l.label}
          </Link>
        ))}
        <Link
          href={ctaHref}
          className="rounded-full bg-[#F5F3EF] px-5 py-2 text-[12px] font-medium uppercase tracking-wider text-[#0A0A0A] transition hover:bg-white"
        >
          {ctaHref === "/dashboard" ? "START FREE" : "START FREE"}
        </Link>
      </nav>

      <button
        type="button"
        onClick={() => setOpenPath(open ? null : pathname)}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white md:hidden"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {open ? (
            <>
              <path d="M6 6l12 12" />
              <path d="M18 6L6 18" />
            </>
          ) : (
            <>
              <path d="M4 5h16" />
              <path d="M4 12h16" />
              <path d="M4 19h16" />
            </>
          )}
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-16 z-40 rounded-[22px] border border-white/10 bg-[#0A0A0A] p-4 md:hidden">
          <div className="flex flex-col gap-4">
            {links.map((l) => (
              <Link
                key={l.label}
                href={l.href}
                className="text-[12px] uppercase tracking-wider text-white/70 transition hover:text-white"
              >
                {l.label}
              </Link>
            ))}
            <Link
              href={ctaHref}
              className="inline-flex w-fit rounded-full bg-[#F5F3EF] px-5 py-2 text-[12px] font-medium uppercase tracking-wider text-[#0A0A0A] transition hover:bg-white"
            >
              {ctaHref === "/dashboard" ? "START FREE" : "START FREE"}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}