"use client";

import { useEffect, useState } from "react";
import { api } from "../../../api";
import type { Finding } from "../../../types";

type StillOpenFinding = Finding & {
  severity_changed?: boolean;
  previous_severity?: string;
};

type ScanDiff = {
  has_previous: boolean;
  new_count: number;
  fixed_count: number;
  still_open_count: number;
  prev_scan_created_at?: string | null;
  new?: Finding[];
  fixed?: Finding[];
  still_open?: StillOpenFinding[];
};

type Section = "new" | "fixed" | "still_open";

function formatDate(value?: string | null): string {
  if (!value) return "previous scan";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "previous scan";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function severityClass(severity: string): string {
  const s = String(severity || "").toLowerCase();
  if (s === "critical" || s === "high") return "text-[#F87171]";
  if (s === "medium") return "text-[#FBBF24]";
  return "text-[#34D399]";
}

export default function ScanDiffPanel({ scanId }: { scanId: string }) {
  const [diff, setDiff] = useState<ScanDiff | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Section | null>(null);

  useEffect(() => {
    if (!scanId) return;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await api.get<ScanDiff>(`/api/scans/${scanId}/diff?details=true`);
        if (!cancelled) {
          if ((res as unknown as { code?: number })?.code && !res.has_previous && !res.new_count && !res.fixed_count && !res.still_open_count) {
            setError("Unable to load scan diff");
          } else {
            setDiff(res);
          }
        }
      } catch (e: unknown) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to load scan diff");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [scanId]);

  if (loading) {
    return <div className="rounded-2xl border border-white/10 bg-[#0D0D12] p-5 text-sm text-white/60">Loading scan diff…</div>;
  }

  if (error) {
    return <div className="rounded-2xl border border-white/10 bg-[#0D0D12] p-5 text-sm text-white/60">{error}</div>;
  }

  if (!diff) return null;

  if (!diff.has_previous) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#0D0D12] p-5">
        <h3 className="text-sm font-medium text-white mb-1">Since last scan</h3>
        <p className="text-sm text-white/60">First scan on this target. Next scan will show what changed.</p>
      </div>
    );
  }

  const rows: Array<{ key: Section; label: string; count: number; items: Array<Finding | StillOpenFinding> }> = [
    { key: "new", label: "New", count: diff.new_count, items: diff.new || [] },
    { key: "fixed", label: "Fixed", count: diff.fixed_count, items: diff.fixed || [] },
    { key: "still_open", label: "Still open", count: diff.still_open_count, items: diff.still_open || [] },
  ];

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0D0D12] p-5">
      <h3 className="text-sm font-medium text-white">
        Since last scan ({formatDate(diff.prev_scan_created_at)}): {diff.new_count} new, {diff.fixed_count} fixed, {diff.still_open_count} still open.
      </h3>
      <div className="mt-3 space-y-2">
        {rows.map((row) => (
          <div key={row.key} className="rounded-lg border border-white/10 bg-[#0A0A0A]">
            <button
              type="button"
              onClick={() => setOpen(open === row.key ? null : row.key)}
              className="flex w-full items-center justify-between px-3 py-2 text-left text-xs text-white/80 hover:text-white"
              aria-expanded={open === row.key}
            >
              <span>{row.label} ({row.count})</span>
              <span className="text-white/50">{open === row.key ? "Hide" : "Show"}</span>
            </button>
            {open === row.key && (
              <div className="border-t border-white/10 px-3 py-2 space-y-2">
                {row.items.length === 0 ? (
                  <p className="text-xs text-white/50">None.</p>
                ) : (
                  row.items.map((f, i) => {
                    const sf = f as StillOpenFinding;
                    return (
                      <div key={`${row.key}-${i}`} className="flex flex-wrap items-center gap-2 font-mono text-xs">
                        <span className={`uppercase ${severityClass(f.severity)}`}>{f.severity}</span>
                        <span className="text-[#A78BFA]">{f.owasp_category}</span>
                        <span className="text-white/70 break-all">{f.endpoint}</span>
                        {sf.severity_changed && (
                          <span className="text-[10px] text-[#FBBF24]">
                            severity changed from {sf.previous_severity}
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
