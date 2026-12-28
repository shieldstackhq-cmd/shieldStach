"use client";

export default function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-white/[0.08] bg-[#0D0D12] p-5 transition-all duration-150 ease-out hover:border-white/[0.16] ${className}`}
    >
      {children}
    </div>
  );
}