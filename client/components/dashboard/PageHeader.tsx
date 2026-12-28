"use client";

export default function PageHeader({
  kicker,
  title,
  subhead,
}: {
  kicker?: string;
  title: string;
  subhead?: string;
}) {
  return (
    <div className="mb-6">
      {kicker && (
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA] mb-2">
          {kicker}
        </p>
      )}
      <h1 className="font-display text-[clamp(2.5rem,4vw,3.5rem)] text-[#F5F3EF] leading-[1.05] mb-2">
        {title}
      </h1>
      {subhead && (
        <p className="text-[15px] text-white/60 leading-relaxed">{subhead}</p>
      )}
    </div>
  );
}