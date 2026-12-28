"use client";

import { apiBase, authFetch, getToken } from "../../lib/auth-client";

import { useEffect, useState } from "react";

const API = apiBase();

export default function TrustScoreGauge() {
  const [score, setScore] = useState<number | null>(null);
  const [breakdown, setBreakdown] = useState<{ scan: number; questionnaire: number; compliance: number; remediation: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [animatedScore, setAnimatedScore] = useState(0);
  const [animatedBreakdown, setAnimatedBreakdown] = useState<{ scan: number; questionnaire: number; compliance: number; remediation: number } | null>(null);

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    authFetch(`${API}/api/trust/score`, {
      method: "POST",
      headers: {},
    })
      .then((r) => {
        if (!r.ok) throw new Error("Failed");
        return r.json();
      })
      .then((data) => {
        const finalScore = data.overall ?? 0;
        const finalBreakdown = data.breakdown ?? null;
        setScore(finalScore);
        setBreakdown(finalBreakdown);

        // Animate score count-up
        const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduced) {
          setAnimatedScore(finalScore);
          setAnimatedBreakdown(finalBreakdown);
          return;
        }

        const duration = 800;
        const startTime = performance.now();
        function update() {
          const elapsed = performance.now() - startTime;
          const progress = Math.min(elapsed / duration, 1);
          const easeOut = 1 - Math.pow(1 - progress, 3);
          setAnimatedScore(Math.round(finalScore * easeOut));
          if (finalBreakdown) {
            setAnimatedBreakdown({
              scan: Math.round(finalBreakdown.scan * easeOut),
              questionnaire: Math.round(finalBreakdown.questionnaire * easeOut),
              compliance: Math.round(finalBreakdown.compliance * easeOut),
              remediation: Math.round(finalBreakdown.remediation * easeOut),
            });
          }
          if (progress < 1) {
            requestAnimationFrame(update);
          } else {
            setAnimatedScore(finalScore);
            setAnimatedBreakdown(finalBreakdown);
          }
        }
        requestAnimationFrame(update);
      })
      .catch(() => setError("Could not load trust score"))
      .finally(() => setLoading(false));
  }, []);

  const pct = animatedScore;
  const readinessLabel = pct >= 80 ? "Ready for a security review" : pct >= 50 ? "Partially ready — fix the top actions" : "Not ready — run a scan and answer a questionnaire first";
  const circumference = 2 * Math.PI * 54;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="rounded-[16px] border border-white/7 bg-[#111827] p-4 sm:p-5">
      <p className="text-[10px] uppercase tracking-widest text-[#64748B] mb-3">Trust Score</p>
      {loading && <p className="text-sm text-[#6E56CF]">Loading...</p>}
      {error && <p className="text-sm text-red-400">{error}</p>}
      {!loading && !error && (
        <div className="flex flex-col items-center">
          <div className="relative w-32 h-32">
            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="8"
              />
              <circle
                cx="60"
                cy="60"
                r="54"
                fill="none"
                stroke="#A78BFA"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                style={{ transition: "stroke-dashoffset 800ms cubic-bezier(0.16,1,0.3,1)" }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-3xl text-[#A78BFA]">{pct}</span>
              <span className="text-[10px] text-[#64748B]">/100</span>
            </div>
          </div>
          {animatedBreakdown && (
            <div className="w-full mt-4 space-y-2">
              {[
                { key: "scan", label: "Scan", value: animatedBreakdown.scan },
                { key: "questionnaire", label: "Questionnaire", value: animatedBreakdown.questionnaire },
                { key: "compliance", label: "Compliance", value: animatedBreakdown.compliance },
                { key: "remediation", label: "Remediation", value: animatedBreakdown.remediation },
              ].map((row, i) => (
                <div key={row.key} className="flex items-center gap-2">
                  <span className="text-[10px] text-[#94A3B8] w-24">{row.label}</span>
                  <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#A78BFA] rounded-full"
                      style={{ width: `${row.value}%`, transition: `width 500ms cubic-bezier(0.16,1,0.3,1) ${i * 50}ms` }}
                    />
                  </div>
                  <span className="text-[10px] text-[#94A3B8] w-8 text-right">{row.value}</span>
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-[#A78BFA] mt-2 text-center font-medium">{readinessLabel}</p>
          <p className="text-[10px] text-[#64748B] mt-3 text-center leading-relaxed">
            Summary of evidence only. Not a security rating.
          </p>
        </div>
      )}
    </div>
  );
}