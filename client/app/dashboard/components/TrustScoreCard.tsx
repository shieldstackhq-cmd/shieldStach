"use client";

import { apiBase, authFetch, getToken } from "../../../lib/auth-client";

import { useEffect, useState } from "react";

const API = apiBase();

type TrustInput = { scan_id?: string; answer_id?: string; task_id?: string; remediation_id?: string; [k: string]: any };

type TraceEntry = {
  component: string;
  score: number;
  weight: number;
  formula: string;
  inputs: TrustInput[];
};

type TrustScore = {
  overall: number;
  breakdown: { scan: number; questionnaire: number; compliance: number; remediation: number };
  evidence: { scans: number; findings_total: number; findings_by_severity: any; answers: number; tasks_done: number; tasks_total: number; remediations_applied: number; remediations_proposed: number };
  explain: { component: string; score: number; weight: number; formula: string }[];
  trace: TraceEntry[];
};

export const TrustScoreCard = () => {
  const [score, setScore] = useState<TrustScore | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showWhy, setShowWhy] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [inputs, setInputs] = useState<TrustInput[]>([]);
  const [inputsLoading, setInputsLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      const token = getToken();
      if (!token) return;
      try {
        const res = await authFetch(`${API}/api/trust/score`, {
          method: "POST",
          headers: {},
        });
        if (!res.ok) throw new Error("Trust score not available");
        setScore(await res.json());
      } catch {
        setError("Trust score not available");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const toggleInputs = async (component: string) => {
    if (expanded === component) {
      setExpanded(null);
      return;
    }
    setExpanded(component);
    setInputsLoading(true);
    const token = getToken();
    try {
      const res = await authFetch(`${API}/api/trust/score/explain?component=${component}`, {
        headers: {},
      });
      if (res.ok) {
        const data = await res.json();
        setInputs(Array.isArray(data.inputs) ? data.inputs : []);
      } else {
        setInputs([]);
      }
    } catch {
      setInputs([]);
    } finally {
      setInputsLoading(false);
    }
  };

  const idOf = (inp: TrustInput) => inp.scan_id || inp.answer_id || inp.task_id || inp.remediation_id || "";

  return (
    <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
      <h3 className="mb-4 text-lg font-medium text-white">Trust Score</h3>
      {loading && <p className="text-sm text-[#A78BFA]">Loading score…</p>}
      {error && <p className="text-sm text-[#64748B]">{error}</p>}
      {score && (
        <>
          <div className="mb-5 flex items-end gap-3">
            <span className="font-display text-5xl leading-none text-[#A78BFA]">{score.overall}</span>
            <span className="pb-1 text-sm text-white/60">/ 100</span>
          </div>

          <div className="mb-5 space-y-2 text-sm">
            {[
              { key: "scan", label: "Scan findings", value: score.breakdown.scan },
              { key: "questionnaire", label: "Questionnaire templates", value: score.breakdown.questionnaire },
              { key: "compliance", label: "Compliance tasks", value: score.breakdown.compliance },
              { key: "remediation", label: "Remediation", value: score.breakdown.remediation },
            ].map((row) => (
              <div key={row.key}>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-white/60">{row.label}</span>
                  <span className="font-mono text-white/80">{row.value}/100</span>
                </div>
                <button
                  onClick={() => toggleInputs(row.key)}
                  className="mt-1 text-[11px] text-[#A78BFA] hover:text-white"
                >
                  {expanded === row.key ? "Hide inputs" : "See inputs"}
                </button>
                {expanded === row.key && (
                  <div className="mt-2 rounded-lg border border-white/10 bg-[#0A0A0A] p-2 text-xs">
                    {inputsLoading && <p className="text-white/60">Loading…</p>}
                    {!inputsLoading && inputs.length === 0 && <p className="text-white/60">No inputs.</p>}
                    {!inputsLoading && inputs.length > 0 && (
                      <ul className="space-y-1">
                        {inputs.map((inp, i) => {
                          const id = idOf(inp);
                          return (
                            <li key={i} className="font-mono text-[10px] text-white/60">
                              <a href={`/dashboard?focus=${encodeURIComponent(id)}`} className="text-[#A78BFA] hover:underline">
                                {id}
                              </a>
                              <span className="ml-2 text-white/60">{JSON.stringify(inp)}</span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="mb-5 flex flex-wrap gap-2 text-xs text-white/60">
            <span className="rounded-full border border-white/10 bg-[#0A0A0A] px-3 py-1">
              {score.evidence.scans} scans
            </span>
            <span className="rounded-full border border-white/10 bg-[#0A0A0A] px-3 py-1">
              {score.evidence.findings_total} findings
            </span>
            <span className="rounded-full border border-white/10 bg-[#0A0A0A] px-3 py-1">
              {score.evidence.answers} answers
            </span>
            <span className="rounded-full border border-white/10 bg-[#0A0A0A] px-3 py-1">
              {score.evidence.tasks_done}/{score.evidence.tasks_total} tasks
            </span>
            <span className="rounded-full border border-white/10 bg-[#0A0A0A] px-3 py-1">
              {score.evidence.remediations_applied} fixes applied
            </span>
          </div>

          <button
            onClick={() => setShowWhy((v) => !v)}
            className="mb-3 text-xs text-[#A78BFA] hover:text-white"
          >
            {showWhy ? "Hide" : "Why this score?"}
          </button>
          {showWhy && (
            <div className="mb-4 space-y-2 text-xs text-white/60">
              {score.explain.map((e) => (
                <div key={e.component} className="rounded-lg bg-[#0A0A0A] border border-white/10 p-2">
                  <div className="font-medium text-white/80">{e.component} — {e.score}/100 (weight {Math.round(e.weight * 100)}%)</div>
                  <div className="font-mono text-[10px] text-white/60">{e.formula}</div>
                </div>
              ))}
            </div>
          )}

          <p className="text-xs leading-relaxed text-white/60">
            Every number links to a record ShieldX stores. The score is not a security rating — it is a summary of the evidence ShieldX has on file.
          </p>
        </>
      )}
    </div>
  );
};