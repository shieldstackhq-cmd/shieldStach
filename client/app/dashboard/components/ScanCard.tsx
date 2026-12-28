"use client";

import { useState, useEffect, useRef } from "react";
import { api } from "../../../api";
import { TrustImpactPanel } from "./TrustImpactPanel";
import type { Scan, Finding } from "../../../types";

export const ScanCard = ({ scan }: { scan?: Scan }) => {
  const [token, setToken] = useState<string | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [proposalDiff, setProposalDiff] = useState("");
  const [showCandidates, setShowCandidates] = useState(false);
  const proposalRef = useRef<HTMLPreElement>(null);
  const scanId = scan?.id;

  useEffect(() => {
    if (typeof window !== "undefined") {
      setToken(localStorage.getItem("token"));
    }
    if (!scanId) {
      setLoading(false);
      return;
    }
    setLoading(true);

    const poll = async () => {
      try {
        const res = await api.get<{ status: string; findings?: Finding[] }>(
          `/api/scans/${scanId}`
        );
        if (res.status === "complete" || res.status === "partial") {
          setFindings(res.findings || []);
          setLoading(false);
        } else {
          setLoading(false);
        }
      } catch (e) {
        setError("Scan poll failed");
        setLoading(false);
      }
    };

    poll();
    const interval = setInterval(poll, 3000);
    return () => clearInterval(interval);
  }, [scanId]);

  const proposeFix = async (findingIndex: number) => {
    if (!scan) return;
    try {
      const res = await api.post<
        { kind: string; diff: string; proposalId: string },
        {}
      >(
        `/api/scans/${scan.id}/findings/${findingIndex}/propose-fix`,
        {}
      );
      setProposalDiff(res.diff || "");
      setModalOpen(true);
    } catch (e) {
      console.error("Propose fix failed:", e);
    }
  };

  const severityClass = (s: string) => {
    const sev = String(s).toUpperCase();
    if (sev === "CRITICAL") return "bg-[#111827] text-[#64748B] border border-red-500/30";
    if (sev === "HIGH") return "bg-orange-500/15 text-orange-400 border border-orange-500/30";
    if (sev === "MEDIUM") return "bg-amber-500/15 text-amber-400 border border-amber-500/30";
    return "bg-green-500/15 text-green-400 border border-green-500/30";
  };

  const confirmedFindings = findings.filter((f) => f.confirmed === true);
  const candidateFindings = findings.filter(
    (f) => f.confirmed === false || f.confirmed === undefined
  );

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0D0D12] p-6">
      <h3 className="text-lg font-medium mb-4 text-white">Scan</h3>
      {scan && (
        <>
          <div className="text-sm text-white/60 mb-2">
            Target: {scan.targetUrl}
          </div>
          <div className="text-sm text-white/60 mb-4">
            Status: {scan.status}
          </div>
          {loading && (
            <p className="text-[#A78BFA] text-sm">Loading findings…</p>
          )}
          {error && (
            <p className="text-[#64748B] text-sm">{error}</p>
          )}
          {findings.length > 0 && (
            <div className="space-y-2 mt-4">
              {confirmedFindings.map((f, i) => (
                <div
                  key={i}
                  className="rounded-lg bg-[#0A0A0A] border border-green-500/20 p-3 font-mono text-xs"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${severityClass(f.severity)}`}
                    >
                      {f.severity}
                    </span>
                    <span className="text-[#A78BFA]">
                      {f.owasp_category}
                    </span>
                    <button
                      onClick={() => proposeFix(i)}
                      className="ml-auto text-xs text-[#A78BFA] hover:text-white"
                    >
                      Propose fix
                    </button>
                  </div>
                  <p className="text-white/80">{f.endpoint}</p>
                  <p className="mt-1 text-white/60 text-sm">
                    {f.fix_suggestion}
                  </p>
                  {scan && token && (
                    <TrustImpactPanel scanId={scan.id} findingIndex={i} token={token} />
                  )}
                </div>
              ))}

              {candidateFindings.length > 0 && (
                <div>
                  <button
                    onClick={() => setShowCandidates((v) => !v)}
                    className="text-xs text-white/60 hover:text-white mt-1 flex items-center gap-1"
                  >
                    <span className="text-[10px] rounded-full bg-[#F59E0B]/30 px-2 py-0.5">
                      {showCandidates
                        ? "Hide candidates"
                        : "Review candidates"}
                    </span>
                    <span className="text-xs text-white/60">
                      {showCandidates ? "↑" : "↓"}
                    </span>
                  </button>
                  {showCandidates && (
                    <div className="mt-2 text-sm text-white/60">
                      <strong>
                        Candidate Findings (review):
                      </strong>
                      {candidateFindings.map((f, i) => (
                        <div
                          key={i}
                          className="rounded-lg bg-[#0A0A0A] border border-orange-500/20 p-3 font-mono text-xs my-2"
                        >
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${severityClass(f.severity)}`}
                          >
                            {f.severity}
                          </span>
                          <span className="text-[#F59E0B]">
                            {f.owasp_category}
                          </span>
                          <p className="mt-1 text-white/60 text-sm">
                            {f.endpoint}
                          </p>
                          <p className="mt-1 text-white/60 text-sm">
                            {f.fix_suggestion}
                          </p>
                          <p className="text-xs text-orange-400 mt-1">
                            ⚠ May be false positive - review before acting
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {modalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="rounded-2xl bg-[#0D0D12] border border-white/20 p-6 max-w-md w-full">
            <h3 className="text-xl font-medium mb-4 text-white">
              Fix Proposal
            </h3>
            <pre
              ref={proposalRef}
              className="bg-[#0A0A0A] border border-white/10 p-4 rounded text-xs font-mono text-white/80 whitespace-pre-wrap break-all max-h-64 overflow-auto"
            >
              {proposalDiff}
            </pre>
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setModalOpen(false)}
                className="text-white/60 hover:text-white text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};