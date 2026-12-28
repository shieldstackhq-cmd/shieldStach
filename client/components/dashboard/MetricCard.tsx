"use client";

export default function MetricCard({
  label,
  value,
  sub,
  primary = false,
  trend,
}: {
  label: string;
  value: string | number;
  sub?: string;
  primary?: boolean;
  trend?: { direction: "up" | "down" | "flat"; value: string };
}) {
  return (
    <div
      className={`rounded-[16px] border border-white/7 bg-[#111827] p-4 sm:p-5 ${
        primary ? "border-[#6E56CF]/30 bg-[#6E56CF]/10" : ""
      }`}
    >
      <p className="text-[10px] uppercase tracking-widest text-[#64748B] mb-2">{label}</p>
      <div className="flex items-end gap-2">
        <span
          className={`font-display leading-none ${
            primary ? "text-4xl text-[#6E56CF]" : "text-2xl text-[#F8FAFC]"
          }`}
        >
          {value}
        </span>
        {sub && <span className="text-xs text-[#64748B] pb-1">{sub}</span>}
      </div>
      {trend && (
        <p className={`text-xs mt-2 ${trend.direction === "up" ? "text-green-400" : trend.direction === "down" ? "text-red-400" : "text-[#64748B]"}`}>
          {trend.direction === "up" ? "↑" : trend.direction === "down" ? "↓" : "→"} {trend.value}
        </p>
      )}
    </div>
  );
}