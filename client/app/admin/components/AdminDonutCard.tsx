"use client";

export interface DonutItem {
  label: string;
  value: number;
  color: string;
}

export interface AdminDonutCardProps {
  title: string;
  subhead?: string;
  centerLabel: string;
  centerSub?: string;
  items: DonutItem[];
}

export default function AdminDonutCard({
  title,
  subhead,
  centerLabel,
  centerSub,
  items,
}: AdminDonutCardProps) {
  const total = items.reduce((a, b) => a + b.value, 0) || 1;
  const r = 42;
  const c = 2 * Math.PI * r;
  const segments = items.map((it, index) => {
    const pct = it.value / total;
    const len = pct * c;
    const offset = items.slice(0, index).reduce((sum, prev) => sum + (prev.value / total) * c, 0);
    return { ...it, pct, len, offset };
  });

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0D0D12] p-4">
      <div className="mb-3">
        <p className="text-sm font-medium text-[#F5F3EF]">{title}</p>
        {subhead && <p className="text-[11px] text-white/60">{subhead}</p>}
      </div>
      <div className="flex items-center gap-4">
        <svg width={100} height={100} viewBox="0 0 100 100" className="shrink-0">
          <circle cx={50} cy={50} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={12} />
          {segments.map((s, i) => (
            <circle
              key={i}
              cx={50}
              cy={50}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={12}
              strokeDasharray={`${s.len} ${c - s.len}`}
              strokeDashoffset={-s.offset}
              transform="rotate(-90 50 50)"
            />
          ))}
          <text x={50} y={48} textAnchor="middle" className="fill-[#F5F3EF]" fontSize={13} fontWeight={600}>
            {centerLabel}
          </text>
          {centerSub && (
            <text x={50} y={62} textAnchor="middle" className="fill-white/40" fontSize={9}>
              {centerSub}
            </text>
          )}
        </svg>
        <div className="flex-1 space-y-2">
          {segments.map((s, i) => (
            <div key={i} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                <span className="text-white/70 truncate">{s.label}</span>
              </div>
              <span className="text-white/60 tabular-nums ml-2">{Math.round(s.pct * 100)}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
