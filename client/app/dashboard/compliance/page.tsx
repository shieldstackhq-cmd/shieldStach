"use client";

import { apiBase, authFetch, getToken } from "../../../lib/auth-client";

import { useState, useEffect } from "react";
import Badge from "../../../components/dashboard/Badge";

const API = apiBase();

const frameworkDefs = [
  { id: "soc2", name: "SOC 2 Type II" },
  { id: "iso", name: "ISO 27001" },
  { id: "hipaa", name: "HIPAA" },
  { id: "gdpr", name: "GDPR" },
];

export default function CompliancePage() {
  const [token, setToken] = useState("");
  const [tab, setTab] = useState("soc2");
  const [coverage, setCoverage] = useState<Record<string, { total: number; withEvidence: number; pct: number }>>({});
  const [tasks, setTasks] = useState<any[]>([]);

  useEffect(() => {
    try { setToken(getToken() || ""); } catch {}
  }, []);

  useEffect(() => {
    if (!token) return;
    // fetch coverage for each framework
    frameworkDefs.forEach((f) => {
      authFetch(`${API}/api/compliance/coverage?framework=${f.id}`, { headers: {} })
        .then((r) => r.json())
        .then((d) => {
          setCoverage((prev) => ({
            ...prev,
            [f.id]: { total: d?.total_controls ?? 0, withEvidence: d?.controls_with_evidence ?? 0, pct: d?.coverage_pct ?? 0 },
          }));
        })
        .catch(() => {});
    });
    authFetch(`${API}/api/compliance/tasks`, { headers: {} })
      .then((r) => r.json())
      .then((d) => { setTasks(Array.isArray(d) ? d : []); })
      .catch(() => {});
  }, [token]);

  const frameworks = frameworkDefs.map((f) => ({
    id: f.id,
    name: f.name,
    pct: coverage[f.id]?.pct ?? 0,
    controls: coverage[f.id] ? `${coverage[f.id].withEvidence}/${coverage[f.id].total}` : "0/0",
  }));

  const fw = frameworks.find((f) => f.id === tab)!;
  const fwTasks = tasks.filter((t) => t.framework === tab);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA] mb-2">Security</p>
        <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.02em] text-[#FAFAFA] leading-[1.05] mb-2">Compliance</h1>
      </div>

      {/* Framework tabs */}
      <div className="flex gap-2 flex-wrap">
        {frameworks.map((f) => (
          <button
            key={f.id}
            onClick={() => setTab(f.id)}
            className={`px-4 py-2 rounded-lg border text-[12px] font-medium transition-colors ${
              tab === f.id ? "bg-[#7C3AED] text-white border-[#7C3AED]" : "bg-[#111115] text-[#A1A1AA] border-[#27272A] hover:border-[#7C3AED]"
            }`}
          >
            {f.name} · {f.pct}%
          </button>
        ))}
      </div>

      <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-[13px] text-[#FAFAFA] font-medium">{fw.name}</p>
            <p className="text-[11px] text-[#A1A1AA]">Controls Complete: {fw.controls}</p>
          </div>
          <p className="font-mono text-2xl text-[#FAFAFA]">{fw.pct}%</p>
        </div>
        <div className="h-2 bg-[#27272A] rounded-sm overflow-hidden mb-6">
          <div className="h-full bg-[#7C3AED]" style={{ width: `${fw.pct}%` }} />
        </div>

        {fwTasks.length === 0 ? (
          <p className="text-[12px] text-[#A1A1AA]">No compliance tasks for this framework yet.</p>
        ) : (
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-[#27272A] text-[#A1A1AA] text-[11px] uppercase tracking-widest">
                <th className="text-left py-2 px-3"></th>
                <th className="text-left py-2 px-3">Task</th>
                <th className="text-left py-2 px-3">Evidence</th>
                <th className="text-left py-2 px-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {fwTasks.map((c, i) => (
                <tr key={i} className="border-b border-[#27272A] last:border-0 hover:bg-[#18181F]">
                  <td className="py-2 px-3"><input type="checkbox" className="w-4 h-4 rounded border-[#27272A] bg-[#09090B] accent-[#7C3AED]" defaultChecked={c.status === "done"} /></td>
                  <td className="py-2 px-3 text-[#FAFAFA]">{c.task_name}</td>
                  <td className="py-2 px-3">
                    <Badge variant={c.evidence_url ? "passed" : "default"}>{c.evidence_url ? "URL" : "—"}</Badge>
                  </td>
                  <td className="py-2 px-3">
                    <Badge variant={c.status === "done" ? "passed" : c.status === "in_progress" ? "running" : "default"}>{c.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
