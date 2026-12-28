"use client";

import { useState } from "react";

import { apiBase, getToken, authFetch } from "../../../lib/auth-client";
const API = apiBase();

type Result = { question: string; answer: string; template_match: number; source: string; review_id?: string };

type Review = { id: string; question_text: string; answer_text: string; template_match: number; status: string; notes?: string };

export const QuestionnaireUpload = () => {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const loadReviews = async () => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await authFetch(`${API}/api/questionnaire/reviews`, {
        headers: {},
      });
      if (res.ok) setReviews(await res.json());
    } catch {}
  };

  const updateReview = async (id: string, status: "approved" | "rejected") => {
    const token = getToken();
    if (!token) return;
    try {
      await authFetch(`${API}/api/questionnaire/reviews/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, notes: notes[id] || "" }),
      });
      await loadReviews();
    } catch {}
  };

  const parseQuestions = (raw: string): string[] => {
    const lines = raw.split(/\n/).map((l) => l.trim()).filter(Boolean);
    const qs: string[] = [];
    for (const line of lines) {
      // Split on question marks
      const parts = line.split("?").map((p) => p.trim()).filter(Boolean);
      for (const p of parts) {
        if (p.length > 5) qs.push(p + "?");
      }
    }
    if (qs.length === 0) {
      // fallback: treat each non-empty line as a question
      return lines.filter((l) => l.length > 5);
    }
    return qs.slice(0, 200);
  };

  const upload = async () => {
    const token = getToken();
    if (!token) return;
    const questions = parseQuestions(text);
    if (questions.length === 0) {
      setError("No questions found.");
      return;
    }
    setLoading(true);
    setError(null);
    setResults([]);
    try {
      const res = await authFetch(`${API}/api/questionnaire/batch`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ questions }),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error || "Upload failed");
      }
      const data = await res.json();
      setResults(data.results || []);
      await loadReviews();
    } catch (e: any) {
      setError(e.message || "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  const copyCsv = async () => {
    const csv = ["Question,Answer,Template Match,Source"]
      .concat(results.map((r) => `"${r.question.replace(/"/g, '""')}","${r.answer.replace(/"/g, '""')}",${r.template_match},${r.source}`))
      .join("\n");
    await navigator.clipboard.writeText(csv);
    alert("Copied CSV to clipboard");
  };

  const downloadTxt = () => {
    const txt = results.map((r) => `Q: ${r.question}\nA: ${r.answer}\n(Match: ${r.template_match})\n`).join("\n");
    const blob = new Blob([txt], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "questionnaire-answers.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
      <h3 className="mb-4 text-lg font-medium text-white">Questionnaire Upload</h3>
      <p className="mb-3 text-xs text-white/60">
        Paste a full security questionnaire. Answers are template-based only. Review every answer before submission.
      </p>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
        placeholder="Paste questionnaire text here..."
        className="w-full rounded-lg border border-white/10 bg-[#0A0A0A] px-3 py-2 text-sm text-white placeholder-white/30"
      />
      <button
        onClick={upload}
        disabled={loading}
        className="mt-3 rounded-full bg-[#F5F3EF] px-4 py-2 text-sm font-medium text-[#0A0A0A] disabled:opacity-50"
      >
        {loading ? "Parsing…" : "Parse"}
      </button>
      {error && <p className="mt-3 text-sm text-[#64748B]">{error}</p>}

      {reviews.length > 0 && (
        <div className="mt-6">
          <h4 className="mb-2 text-sm font-medium text-white">Review drafts</h4>
          <div className="space-y-2">
            {reviews.map((r) => (
              <div key={r.id} className="rounded-lg border border-white/10 bg-[#0A0A0A] p-3 text-sm text-white/80">
                <p className="mb-1">{r.question_text}</p>
                <p className="mb-2 text-white/60">{r.answer_text}</p>
                <p className="mb-2 text-xs text-white/60">Match: {r.template_match} · Status: {r.status}</p>
                {r.status === "draft" && (
                  <>
                    <input
                      value={notes[r.id] || ""}
                      onChange={(e) => setNotes((prev) => ({ ...prev, [r.id]: e.target.value }))}
                      placeholder="Notes (optional)"
                      className="mb-2 w-full rounded-lg border border-white/10 bg-[#0A0A0A] px-3 py-2 text-sm text-white placeholder-white/30"
                    />
                    <div className="flex gap-2">
                      <button onClick={() => updateReview(r.id, "approved")} className="rounded-full bg-green-500/20 px-3 py-1 text-xs text-green-400 hover:bg-green-500/30">Approve</button>
                      <button onClick={() => updateReview(r.id, "rejected")} className="rounded-full bg-[#111827] px-3 py-1 text-xs text-[#64748B] hover:bg-[#111827]">Reject</button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
          <button
            disabled={reviews.filter((r) => r.status === "approved").length === 0}
            onClick={async () => {
              const token = getToken();
              if (!token) return;
              const res = await authFetch(`${API}/api/questionnaire/reviews/export?status=approved&format=csv`, {
                headers: {},
              });
              const blob = await res.blob();
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = "questionnaire-approved.csv";
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="mt-3 rounded-full bg-[#F5F3EF] px-4 py-2 text-sm font-medium text-[#0A0A0A] disabled:opacity-50"
          >
            Export approved answers
          </button>
        </div>
      )}

      {results.length > 0 && (
        <div className="mt-6">
          <div className="mb-3 flex gap-2">
            <button onClick={copyCsv} className="rounded-full bg-white/10 px-3 py-1 text-xs text-white hover:bg-white/20">Copy as CSV</button>
            <button onClick={downloadTxt} className="rounded-full bg-white/10 px-3 py-1 text-xs text-white hover:bg-white/20">Download .txt</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-white/80">
              <thead>
                <tr className="text-left text-xs text-white/60">
                  <th className="pb-2">Question</th>
                  <th className="pb-2">Answer</th>
                  <th className="pb-2">Match</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={i} className="border-t border-white/10">
                    <td className="py-2 pr-2 align-top">{r.question}</td>
                    <td className="py-2 pr-2 align-top text-white/60">{r.answer}</td>
                    <td className="py-2 align-top">{r.template_match}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
