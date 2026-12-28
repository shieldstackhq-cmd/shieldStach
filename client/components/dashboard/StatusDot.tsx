"use client";

const colorMap: Record<string, string> = {
  critical: "#EF4444",
  high: "#F97316",
  medium: "#F59E0B",
  low: "#64748B",
  success: "#22C55E",
  warning: "#F59E0B",
  info: "#38BDF8",
  pending: "#64748B",
  open: "#F97316",
  mitigated: "#22C55E",
  accepted: "#38BDF8",
  closed: "#64748B",
};

export default function StatusDot({
  status,
  size = 8,
}: {
  status: string;
  size?: number;
}) {
  const color = colorMap[status.toLowerCase()] || "#64748B";
  return (
    <span
      className="inline-block rounded-full shrink-0"
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        boxShadow: `0 0 4px ${color}40`,
      }}
    />
  );
}