"use client";

import { useEffect, useState } from "react";

type ScanLine = {
  kind: "cmd" | "info" | "CRITICAL" | "HIGH" | "MEDIUM" | "score" | "done";
  text: string;
};

const SEQUENCE: ScanLine[] = [
  { kind: "cmd", text: "$ shieldx scan https://demo.owasp-juice.shop" },
  { kind: "info", text: "Resolving target... 200 OK" },
  { kind: "info", text: "Running 10 fetch-based OWASP checks..." },
  { kind: "CRITICAL", text: "A01  Exposed /admin endpoint" },
  { kind: "HIGH", text: "A03  SQL injection reflected" },
  { kind: "MEDIUM", text: "A05  Missing CSP header" },
  { kind: "MEDIUM", text: "A02  Missing HSTS header" },
  { kind: "score", text: "Score: 34/100 — 4 findings" },
  { kind: "info", text: "Posting PR comment... done" },
  { kind: "done", text: "✓ scan complete in 8.4s" },
];

const severityChip: Record<string, string> = {
  CRITICAL: "bg-red-500/20 text-red-300 border border-red-500/40",
  HIGH: "bg-orange-500/20 text-orange-300 border border-orange-500/40",
  MEDIUM: "bg-amber-500/20 text-amber-300 border border-amber-500/40",
};

export function HeroScanner() {
  const [count, setCount] = useState(1);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;

    const tick = (i: number) => {
      if (cancelled) return;
      setCount(i);
      if (i < SEQUENCE.length) {
        timer = setTimeout(() => tick(i + 1), 550);
      } else {
        timer = setTimeout(() => tick(0), 3000);
      }
    };

    tick(1);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  const visible = SEQUENCE.slice(0, count);

  return (
    <div
      className="relative w-full min-h-[420px] rounded-3xl border border-white/10 bg-[#0D0D12] overflow-hidden"
    >
      {/* Radar background */}
      <svg
        className="absolute inset-0 w-full h-full opacity-60"
        viewBox="0 0 800 420"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <circle cx="400" cy="210" r="200" stroke="rgba(167,139,250,0.12)" strokeWidth="1" fill="none" />
        <circle cx="400" cy="210" r="150" stroke="rgba(167,139,250,0.12)" strokeWidth="1" fill="none" />
        <circle cx="400" cy="210" r="100" stroke="rgba(167,139,250,0.12)" strokeWidth="1" fill="none" />
        <circle cx="400" cy="210" r="50" stroke="rgba(167,139,250,0.12)" strokeWidth="1" fill="none" />
        <line
          x1="400"
          y1="210"
          x2="400"
          y2="10"
          stroke="rgba(167,139,250,0.25)"
          strokeWidth="1"
          style={{ transformOrigin: "400px 210px", animation: "spin 8s linear infinite" }}
        />
      </svg>

      {/* Top bar */}
      <div className="relative z-10 flex items-center justify-between px-6 py-3 border-b border-white/5 bg-white/[0.02]">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
        </div>
        <span className="text-[11px] font-mono text-white/60">shieldx scan</span>
        <span className="text-[10px] uppercase tracking-widest text-emerald-400/80">LIVE</span>
      </div>

      {/* Terminal body */}
      <div className="relative z-10 p-6 min-h-[340px] font-mono text-[12px] leading-[1.8] text-white/80 overflow-y-auto">
        {visible.map((line, idx) =>
          severityChip[line.kind] ? (
            <div key={idx} className="flex items-start gap-3 mb-1">
              <span
                className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-bold uppercase leading-tight ${severityChip[line.kind]}`}
              >
                {line.kind}
              </span>
              <span className="text-white/90">{line.text}</span>
            </div>
          ) : (
            <div
              key={idx}
              className={
                line.kind === "cmd"
                  ? "text-[#A78BFA] mb-1"
                  : line.kind === "done"
                    ? "text-emerald-400 mb-1"
                    : line.kind === "score"
                      ? "text-[#F5F3EF] font-bold mb-1"
                      : "text-white/70 mb-1"
              }
            >
              {line.text}
            </div>
          )
        )}
      </div>

      {/* Bottom-left pills */}
      <div className="absolute bottom-5 left-6 z-10 flex flex-col gap-2">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/5 border border-white/10 px-3 py-1.5 text-[9px] uppercase tracking-[0.15em] text-white/60">
          <span className="w-1.5 h-1.5 rounded-full bg-[#A78BFA]" />
          ROW-LEVEL TENANT ISOLATION
        </span>
        <span className="inline-flex items-center gap-2 rounded-full bg-white/5 border border-white/10 px-3 py-1.5 text-[9px] uppercase tracking-[0.15em] text-white/60">
          <span className="w-1.5 h-1.5 rounded-full bg-[#67E8F9]" />
          TENANT-ISOLATED QUERIES
        </span>
      </div>


      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}