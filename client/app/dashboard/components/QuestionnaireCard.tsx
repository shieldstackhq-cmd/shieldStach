"use client";

import { useState, useEffect } from "react";
import { api } from "../../../api";
import type { QuestionnaireAnswer } from "../../../types";

export const QuestionnaireCard = () => {
  const [framework, setFramework] = useState<"soc2" | "gdpr" | "hipaa">("soc2");
  const [questions, setQuestions] = useState<QuestionnaireAnswer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get<QuestionnaireAnswer[]>(`/api/questionnaire/answers?framework=${framework}`);
        setQuestions(res);
        setLoading(false);
      } catch (e) {
        setError("Questions not available");
        setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, [framework]);

  const frameworks = ["soc2", "gdpr", "hipaa"];

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0D0D12] p-6">
      <h3 className="text-lg font-medium mb-4 text-white">Questionnaire</h3>
      <div className="flex gap-2 mb-4">
        {frameworks.map((f) => (
          <button
            key={f}
            onClick={() => setFramework(f as "soc2" | "gdpr" | "hipaa")}
            className={`px-3 py-1 rounded-full text-xs uppercase tracking-wider border ${
              framework === f ? "bg-[#7C3AED]/20 border-[#7C3AED] text-white" : "border-white/10 text-white/60"
            }`}
          >
            {f.toUpperCase()}
          </button>
        ))}
      </div>

      <p className="mb-4 rounded-lg border border-white/10 bg-[#0A0A0A] p-3 text-xs leading-relaxed text-white/55">
        Template answers are starting points. They are not verified claims about your security posture. Review each answer before submitting to a buyer.
      </p>

      {loading && <p className="text-[#A78BFA] text-sm">Loading questions…</p>}
      {error && <p className="text-[#64748B] text-sm">{error}</p>}

      {questions.length > 0 && (
        <ul className="space-y-2">
          {questions.map((q, i) => (
            <li key={i} className="rounded-lg bg-[#0A0A0A] border border-white/10 p-3">
              <p className="text-sm text-white/80 mb-2">{q.question_text}</p>
              <div className="flex justify-between items-center text-xs text-white/60">
                <span title="0–100 is a template-match heuristic, not a measure of whether the control exists in your company.">
                  Template match: {q.confidence_score}/100
                </span>
                <span className="text-[#A78BFA]">{q.source}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
