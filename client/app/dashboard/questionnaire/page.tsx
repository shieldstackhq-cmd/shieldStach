"use client";

import { apiBase, authFetch, getToken } from "../../../lib/auth-client";

import { useState, useRef, useEffect } from "react";
import Badge from "../../../components/dashboard/Badge";

const API = apiBase();

export default function QuestionnairePage() {
  const [selected, setSelected] = useState(0);
  const [token, setToken] = useState("");
  const [uploading, setUploading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const questions = [
    { q: "Do you encrypt data at rest?", status: "NEEDS REVIEW", match: 72 },
    { q: "Do you enforce MFA for all users?", status: "APPROVED", match: 95 },
    { q: "How do you handle incident response?", status: "FLAGGED", match: 40 },
  ];
  const sel = questions[selected];

  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    try { setToken(getToken() || ""); } catch {}
  }, []);

  const handleUpload = async (file: File) => {
    if (!token) return;
    setUploading(true);
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const qs = lines.map((l) => {
        // take first CSV column if comma present
        const first = l.split(",")[0].replace(/^"|"$/g, "").trim();
        return first || l;
      }).filter(Boolean);
      if (qs.length === 0) { setUploading(false); return; }
      await authFetch(`${API}/api/questionnaire/batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questions: qs }),
      });
    } catch {}
    setUploading(false);
  };

  const handleExport = async () => {
    if (!token) return;
    setExporting(true);
    try {
      const res = await authFetch(`${API}/api/questionnaire/reviews/export?status=approved&format=csv`, {
        headers: {},
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "questionnaire-approved.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {}
    setExporting(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA] mb-2">Security</p>
          <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.02em] text-[#FAFAFA] leading-[1.05] mb-2">Questionnaire</h1>
        </div>
        <div className="flex gap-2">
          <button className="px-3 py-1.5 rounded-lg bg-[#111115] text-[#FAFAFA] text-[12px] border border-[#27272A] hover:border-[#7C3AED] transition-colors">Paste Questionnaire</button>
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="px-3 py-1.5 rounded-lg bg-[#111115] text-[#FAFAFA] text-[12px] border border-[#27272A] hover:border-[#7C3AED] transition-colors disabled:opacity-60"
          >
            {uploading ? "Uploading…" : "Upload CSV/XLSX"}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.xlsx,.txt"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleUpload(f);
              e.target.value = "";
            }}
          />
          <button
            onClick={handleExport}
            disabled={exporting}
            className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-[12px] font-medium hover:bg-[#8B5CF6] transition-colors disabled:opacity-60"
          >
            {exporting ? "Exporting…" : "Export Approved Answers"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4" style={{ minHeight: 480 }}>
        {/* Left pane */}
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-4 flex flex-col">
          <input placeholder="Search questions…" className="mb-3 px-3 py-1.5 rounded-lg bg-[#09090B] border border-[#27272A] text-[12px] text-[#FAFAFA] placeholder:text-[#A1A1AA] outline-none focus:border-[#7C3AED]" />
          <div className="flex-1 space-y-2 overflow-y-auto">
            {questions.map((q, i) => (
              <button
                key={i}
                onClick={() => setSelected(i)}
                className={`w-full text-left p-3 rounded-lg border transition-colors ${selected === i ? "bg-[#18181F] border-[#7C3AED]" : "bg-[#09090B] border-[#27272A] hover:border-[#7C3AED]"}`}
              >
                <p className="text-[13px] text-[#FAFAFA] mb-1">{q.q}</p>
                <Badge variant={q.status === "APPROVED" ? "passed" : q.status === "FLAGGED" ? "critical" : "default"}>{q.status}</Badge>
              </button>
            ))}
          </div>
        </div>

        {/* Right pane */}
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[13px] text-[#FAFAFA] font-medium">{sel.q}</p>
            <Badge variant="default">Match {sel.match}</Badge>
          </div>
          <div className="flex gap-2 mb-4 flex-wrap">
            <span className="px-2 py-0.5 rounded bg-[#18181F] border border-[#27272A] text-[10px] font-mono text-[#A1A1AA]">SOC 2 CC6.1</span>
            <span className="px-2 py-0.5 rounded bg-[#18181F] border border-[#27272A] text-[10px] font-mono text-[#A1A1AA]">ISO 27001 A.9</span>
          </div>
          <p className="text-[11px] text-[#A1A1AA] mb-2">Source: Template Library</p>
          <textarea
            defaultValue="We enforce encryption at rest using AES-256 across all data stores, with keys managed via KMS."
            className="flex-1 min-h-[120px] bg-[#09090B] border border-[#27272A] rounded-lg p-3 text-[13px] text-[#FAFAFA] placeholder:text-[#A1A1AA] outline-none focus:border-[#7C3AED] resize-none"
          />
          <button className="mt-4 px-4 py-2 rounded-lg bg-[#7C3AED] text-white text-sm font-medium hover:bg-[#8B5CF6] transition-colors self-start">
            Approve Answer
          </button>
        </div>
      </div>
    </div>
  );
}
