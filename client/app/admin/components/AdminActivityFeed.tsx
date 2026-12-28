"use client";

import Link from "next/link";
import { LucideIcon } from "lucide-react";

export interface ActivityItem {
  id: string;
  icon: LucideIcon;
  iconTint?: string;
  iconColor?: string;
  title: string;
  subtitle?: string;
  time: string;
  href?: string;
}

export interface AdminActivityFeedProps {
  title: string;
  subhead?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  items: ActivityItem[];
  emptyText?: string;
}

export default function AdminActivityFeed({
  title,
  subhead,
  viewAllHref,
  viewAllLabel = "View all →",
  items,
  emptyText = "Nothing here",
}: AdminActivityFeedProps) {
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
      {items.length === 0 ? (
        <div className="px-4 py-8 text-center text-[12px] text-white/60">{emptyText}</div>
      ) : (
        <ul className="divide-y divide-white/[0.06]">
          {items.map((it) => {
            const Icon = it.icon;
            const row = (
              <div className="flex items-start gap-3 px-4 py-3 hover:bg-white/[0.03] transition-colors">
                <div className={`w-8 h-8 rounded-lg ${it.iconTint || "bg-[#A78BFA]/10"} flex items-center justify-center shrink-0`}>
                  <Icon size={14} className={it.iconColor || "text-[#A78BFA]"} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] text-[#F5F3EF] truncate">{it.title}</p>
                  {it.subtitle && <p className="text-[11px] text-white/60 truncate">{it.subtitle}</p>}
                </div>
                <span className="text-[10px] text-white/60 shrink-0 mt-0.5">{it.time}</span>
              </div>
            );
            return (
              <li key={it.id}>
                {it.href ? <Link href={it.href}>{row}</Link> : row}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
