"use client";

import Link from "next/link";

export interface AdminRecentTableProps {
  title: string;
  subhead?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  children: React.ReactNode;
  empty?: boolean;
  emptyText?: string;
}

export default function AdminRecentTable({
  title,
  subhead,
  viewAllHref,
  viewAllLabel = "View all →",
  children,
  empty = false,
  emptyText = "No data",
}: AdminRecentTableProps) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0D0D12] overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.08]">
        <div>
          <p className="text-sm font-medium text-[#F5F3EF]">{title}</p>
          {subhead && <p className="text-[11px] text-white/60">{subhead}</p>}
        </div>
        {viewAllHref && (
          <Link href={viewAllHref} className="text-[11px] text-[#A78BFA] hover:underline">
            {viewAllLabel}
          </Link>
        )}
      </div>
      {empty ? (
        <div className="px-4 py-8 text-center text-[12px] text-white/60">{emptyText}</div>
      ) : (
        <div className="overflow-x-auto">{children}</div>
      )}
    </div>
  );
}
