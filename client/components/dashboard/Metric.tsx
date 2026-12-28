"use client";

export default function Metric({
  value,
  label,
  sub,
  primary = false,
}: {
  value: string | number;
  label: string;
  sub?: string;
  primary?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <span
        className={`font-[var(--font-instrument-serif)] tabular-nums leading-none ${
          primary ? "text-6xl text-[#6E56CF]" : "text-3xl text-[#F8FAFC]"
        }`}
      >
        {value}
      </span>
      <span className="text-[11px] uppercase tracking-[0.2em] text-[#64748B]">
        {label}
      </span>
      {sub && <span className="text-xs text-[#94A3B8]">{sub}</span>}
    </div>
  );
}