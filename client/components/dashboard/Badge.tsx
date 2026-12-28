"use client";

const variants: Record<string, string> = {
  critical: "text-[#F87171] bg-[rgba(239,68,68,0.12)] border-[rgba(239,68,68,0.3)]",
  high: "text-[#F97316] bg-[rgba(249,115,22,0.12)] border-[rgba(249,115,22,0.3)]",
  medium: "text-[#EAB308] bg-[rgba(234,179,8,0.12)] border-[rgba(234,179,8,0.3)]",
  low: "text-[#A1A1AA] bg-[rgba(113,113,122,0.12)] border-[rgba(113,113,122,0.3)]",
  passed: "text-[#10B981] bg-[rgba(16,185,129,0.12)] border-[rgba(16,185,129,0.3)]",
  active: "text-[#10B981] bg-[rgba(16,185,129,0.12)] border-[rgba(16,185,129,0.3)]",
  verified: "text-[#10B981] bg-[rgba(16,185,129,0.12)] border-[rgba(16,185,129,0.3)]",
  complete: "text-[#10B981] bg-[rgba(16,185,129,0.12)] border-[rgba(16,185,129,0.3)]",
  running: "text-[#A78BFA] bg-[rgba(124,58,237,0.12)] border-[rgba(124,58,237,0.3)]",
  expired: "text-[#F87171] bg-[rgba(239,68,68,0.12)] border-[rgba(239,68,68,0.3)]",
  default: "text-[#A1A1AA] bg-[#18181F] border-[#27272A]",
};

export default function Badge({
  children,
  variant = "default",
  className = "",
}: {
  children: React.ReactNode;
  variant?: string;
  className?: string;
}) {
  const v = variants[variant.toLowerCase()] || variants.default;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 text-[10px] uppercase tracking-widest font-medium border rounded ${v} ${className}`}
    >
      {children}
    </span>
  );
}
