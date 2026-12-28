"use client";

import { LucideIcon } from "lucide-react";

export interface AdminKpiCardProps {
  label: string;
  value: string | number;
  deltaText?: string;
  deltaPositive?: boolean;
  deltaNeutral?: boolean;
  icon: LucideIcon;
  iconTint?: string;
  iconColor?: string;
  sparkline?: number[];
  sparklineNote?: string;
  valueClassName?: string;
}

function Sparkline({ data, note }: { data?: number[]; note?: string }) {
  const w = 80;
  const h = 28;
  const hasData = Array.isArray(data) && data.length > 1 && data.some((v) => v !== data[0]);
  const pts = hasData ? data! : (data && data.length ? data : [0, 0]);
  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const range = max - min || 1;
  const coords = pts
    .map((v, i) => {
      const x = (i / (pts.length - 1 || 1)) * w;
      const y = h - ((v - min) / range) * (h - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <div className="mt-2">
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="block">
        <polyline
          points={coords}
          fill="none"
          stroke="#A78BFA"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={hasData ? 0.9 : 0.3}
        />
      </svg>
      {!hasData && note && (
        <p className="text-[9px] text-white/60 mt-0.5">{note}</p>
      )}
    </div>
  );
}

export default function AdminKpiCard({
  label,
  value,
  deltaText,
  deltaPositive = true,
  deltaNeutral = false,
  icon: Icon,
  iconTint = "bg-[#A78BFA]/10",
  iconColor = "text-[#A78BFA]",
  sparkline,
  sparklineNote,
  valueClassName = "text-[#F5F3EF]",
}: AdminKpiCardProps) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0D0D12] p-4 flex flex-col">
      <div className="flex items-start justify-between mb-2">
        <p className="text-[11px] uppercase tracking-widest text-white/60">{label}</p>
        <div className={`w-8 h-8 rounded-lg ${iconTint} flex items-center justify-center`}>
          <Icon size={16} className={iconColor} />
        </div>
      </div>
      <p className={`text-[28px] font-medium tabular-nums leading-none ${valueClassName}`}>
        {value}
      </p>
      {deltaText && (
        <div className="mt-2">
          <span
            className={`text-[11px] font-medium ${
              deltaNeutral
                ? "text-white/60"
                : deltaPositive
                ? "text-emerald-400"
                : "text-red-400"
            }`}
          >
            {deltaNeutral ? deltaText : deltaPositive ? `↗ ${deltaText}` : `↘ ${deltaText}`}
          </span>
        </div>
      )}
      <Sparkline data={sparkline} note={sparklineNote} />
    </div>
  );
}
