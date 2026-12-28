"use client";

import Link from "next/link";

export interface AdminProgressRowProps {
  label: string;
  value: number | string;
  target?: number | string;
  pct?: number;
  subLabel?: string;
  linkHref?: string;
  linkText?: string;
}

export default function AdminProgressRow({
  label,
  value,
  target,
  pct = 0,
  subLabel,
  linkHref,
  linkText,
}: AdminProgressRowProps) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0D0D12] p-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-sm font-medium text-[#F5F3EF]">{label}</p>
        {linkHref && (
          <Link href={linkHref} className="text-[11px] text-[#A78BFA] hover:underline">
            {linkText || "Review →"}
          </Link>
        )}
      </div>
      <div className="flex items-baseline gap-1 mb-2">
        <span className="text-[22px] font-medium tabular-nums text-[#F5F3EF]">{value}</span>
        {target !== undefined && (
          <span className="text-[11px] text-white/60">/ {target}</span>
        )}
      </div>
      <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
        <div
          className="h-full bg-[#A78BFA] rounded-full transition-all"
          style={{ width: `${clamped}%` }}
        />
      </div>
      <div className="flex items-center justify-between mt-1.5">
        <span className="text-[10px] text-white/60">{subLabel}</span>
        <span className="text-[10px] text-white/60 tabular-nums">{Math.round(clamped)}%</span>
      </div>
    </div>
  );
}
