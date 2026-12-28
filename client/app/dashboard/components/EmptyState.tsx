"use client";

export default function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon?: string;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-white/7 bg-[#111827] p-8 text-center">
      {icon && <div className="text-3xl mb-3 text-[#64748B]">{icon}</div>}
      <h3 className="text-sm font-medium text-[#F8FAFC] mb-1">{title}</h3>
      {description && (
        <p className="text-xs text-[#94A3B8] mb-4 max-w-[280px] leading-relaxed">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="rounded-lg bg-[#A78BFA] px-4 py-2 text-xs font-medium text-[#0A0A0A] hover:bg-[#C4B5FD] transition-colors"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}