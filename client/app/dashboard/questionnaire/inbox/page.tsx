"use client";

import { apiBase, authFetch, getToken } from "../../../../lib/auth-client";

import { useState, useEffect } from "react";
import PageHeader from "../../../../components/dashboard/PageHeader";

const API = apiBase();

export default function QuestionnaireInboxPage() {
  const [token, setToken] = useState("");
  const [text, setText] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [parsed, setParsed] = useState(0);
  const [approved, setApproved] = useState(0);
  const [rejected, setRejected] = useState(0);

  useEffect(() => {
    const t = getToken();
    if (t) setToken(t);
  }, []);

  const parse = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError("");
    const questions = text
      .split(/[\\n?]/)
      .map((q) => q.trim())
      .filter((q) => q.length > 0);

    try {
      const res = await authFetch(`${API}/api/questionnaire/batch`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ questions }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to parse");
      } else {
        setResults(data.results || []);
        setParsed(questions.length);
      }
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  };

  const approve = async (reviewId: string) => {
    try {
      await authFetch(`${API}/api/questionnaire/reviews/${reviewId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "approved" }),
      });
      setResults((prev) =>
        prev.map((r) => (r.review_id === reviewId ? { ...r, status: "approved" } : r))
      );
      setApproved((a) => a + 1);
    } catch {
      // ignore
    }
  };

  const reject = async (reviewId: string) => {
    try {
      await authFetch(`${API}/api/questionnaire/reviews/${reviewId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: "rejected" }),
      });
      setResults((prev) =>
        prev.map((r) => (r.review_id === reviewId ? { ...r, status: "rejected" } : r))
      );
      setRejected((a) => a + 1);
    } catch {
      // ignore
    }
  };

  const exportCsv = () => {
    window.open(`${API}/api/questionnaire/reviews/export?status=approved&format=csv`, "_blank");
  };

  const copyApproved = () => {
    const approvedAnswers = results
      .filter((r) => r.status === "approved" || r.approved)
      .map((r) => `Q: ${r.question}\nA: ${r.answer}`)
      .join("\n\n");
    navigator.clipboard.writeText(approvedAnswers);
  };

  const shareTrustCenter = () => {
    const link = `${window.location.origin}/trust?tenant=`;
    navigator.clipboard.writeText(link);
    alert("Trust Center link copied. Share it with your buyer to deflect the questionnaire.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="QUESTIONNAIRE"
        title="Inbox"
        subhead="Paste the questionnaire your customer sent you."
      />
      <div className="rounded-[30px] bg-[#0D0D12] p-6 text-white sm:p-8">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste the questionnaire your customer sent you."
          className="w-full h-40 rounded-[22px] border border-white/10 bg-[#0A0A0A] p-4 text-sm text-white placeholder-white/30 focus:border-[#A78BFA] focus:outline-none"
        />
        <div className="mt-4 flex gap-3">
          <button
            onClick={parse}
            disabled={loading}
            className="rounded-full bg-[#A78BFA] px-6 py-2 text-sm font-medium text-[#0A0A0A] transition hover:bg-[#C4B5FD]"
          >
            {loading ? "Parsing..." : "Parse"}
          </button>
          <button
            onClick={shareTrustCenter}
            className="rounded-full border border-white/10 px-6 py-2 text-sm text-white/60 transition hover:text-white/90"
          >
            Share Trust Center instead
          </button>
        </div>
        {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
      </div>

      {results.length > 0 && (
        <div className="rounded-[30px] bg-[#0D0D12] p-6 text-white sm:p-8">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm text-white/60">
              {parsed} questions parsed. {approved} approved. {rejected} rejected.
            </p>
            <div className="flex gap-3">
              <button
                onClick={exportCsv}
                className="rounded-full border border-white/10 px-4 py-2 text-xs text-white/60 transition hover:text-white/90"
              >
                Export approved answers as CSV
              </button>
              <button
                onClick={copyApproved}
                className="rounded-full border border-white/10 px-4 py-2 text-xs text-white/60 transition hover:text-white/90"
              >
                Copy approved answers
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-white/80">
              <thead>
                <tr className="border-b border-white/[0.08]">
                  <th className="px-4 py-3 text-[11px] uppercase tracking-wider text-white/60">Question</th>
                  <th className="px-4 py-3 text-[11px] uppercase tracking-wider text-white/60">Template answer</th>
                  <th className="px-4 py-3 text-[11px] uppercase tracking-wider text-white/60">Match score</th>
                  <th className="px-4 py-3 text-[11px] uppercase tracking-wider text-white/60">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.08]">
                {results.map((r, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-3 max-w-[200px] truncate">{r.question}</td>
                    <td className="px-4 py-3 max-w-[300px] truncate">{r.answer}</td>
                    <td className="px-4 py-3">{r.template_match ?? r.match_score ?? 0}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => approve(r.review_id)}
                          className="rounded-full bg-[#34D399]/20 px-3 py-1 text-xs text-[#34D399] hover:bg-[#34D399]/30"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => reject(r.review_id)}
                          className="rounded-full bg-red-500/20 px-3 py-1 text-xs text-red-400 hover:bg-red-500/30"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}