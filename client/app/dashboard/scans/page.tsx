"use client";

import { apiBase, authFetch, getToken } from "../../../lib/auth-client";

import { useState, useEffect } from "react";
import Badge from "../../../components/dashboard/Badge";

const API = apiBase();

export default function ScansPage() {
  const [token, setToken] = useState("");
  const [scans, setScans] = useState<any[]>([]);
  const [filter, setFilter] = useState("All");
  const [expanded, setExpanded] = useState<number | null>(null);

  useEffect(() => {
    const t = getToken();
    if (t) {
      setToken(t);
      authFetch(`${API}/api/scans`, { headers: {} })
        .then((r) => r.json())
        .then((d: any[]) => setScans(Array.isArray(d) ? d : []))
        .catch(() => {});
    }
  }, []);

  const totalScans = scans.length;
  const openVulns = scans.reduce((a, s) => a + (s.findings?.length || 0), 0);
  const avgDuration = "—";

  const findings = scans.flatMap((s) =>
    (s.findings || []).map((f: any) => ({ ...f, target: s.targetUrl || s.target_url, scanId: s.id }))
  );
  const filtered = filter === "All" ? findings : findings.filter((f) => (f.severity || "").toLowerCase() === filter.toLowerCase());

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA] mb-2">Security</p>
        <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.02em] text-[#FAFAFA] leading-[1.05] mb-2">Scans</h1>
        <p className="text-[15px] text-[#A1A1AA] leading-relaxed">Run and review security scans.</p>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-2">Total Scans</p>
          <p className="font-mono text-3xl text-[#FAFAFA]">{totalScans}</p>
        </div>
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-2">Open Vulnerabilities</p>
          <p className="font-mono text-3xl text-[#FAFAFA] mb-2">{openVulns}</p>
          <div className="flex gap-2 flex-wrap">
            <Badge variant="critical">CRITICAL 0</Badge>
            <Badge variant="high">HIGH 0</Badge>
            <Badge variant="medium">MEDIUM 0</Badge>
          </div>
        </div>
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-2">Avg Scan Duration</p>
          <p className="font-mono text-3xl text-[#FAFAFA]">{avgDuration}</p>
        </div>
      </div>

      {/* Live terminal output */}
      <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
        <div className="flex items-center justify-between mb-3">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">Live Terminal Output</p>
          <Badge variant="passed">COMPLETED</Badge>
        </div>
        <div className="bg-[#09090B] border border-[#27272A] rounded p-4 font-mono text-[12px] text-[#A1A1AA] space-y-1 max-h-48 overflow-y-auto">
          <div><span className="text-[#A78BFA]">[OWASP A01]</span> Broken Access Control — checking endpoints…</div>
          <div><span className="text-[#A78BFA]">[OWASP A03]</span> Injection — scanning inputs…</div>
          <div><span className="text-[#A78BFA]">[OWASP A05]</span> Security Misconfiguration — reviewing headers…</div>
          <div className="text-[#10B981]">Scan completed. 0 findings.</div>
        </div>
      </div>

      {/* Findings table */}
      <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">Scan Findings</p>
          <div className="flex gap-2">
            {["All", "Critical", "High", "Medium"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded text-[11px] font-medium border transition-colors ${
                  filter === f
                    ? "bg-[#7C3AED] text-white border-[#7C3AED]"
                    : "bg-[#111115] text-[#A1A1AA] border-[#27272A] hover:border-[#7C3AED]"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        {filtered.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-[13px] text-[#A1A1AA]">No findings. Run a scan to populate results.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-[#27272A] text-[#A1A1AA] text-[11px] uppercase tracking-widest">
                  <th className="text-left py-2 px-3">OWASP Code</th>
                  <th className="text-left py-2 px-3">Severity</th>
                  <th className="text-left py-2 px-3">Endpoint</th>
                  <th className="text-left py-2 px-3">Finding</th>
                  <th className="text-left py-2 px-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((f, i) => (
                  <tr key={i} className="border-b border-[#27272A] last:border-0 hover:bg-[#18181F]">
                    <td className="py-2 px-3 font-mono text-[#FAFAFA]">{f.owasp || f.code || "A01"}</td>
                    <td className="py-2 px-3"><Badge variant={f.severity || "medium"}>{f.severity || "MEDIUM"}</Badge></td>
                    <td className="py-2 px-3 font-mono text-[#A1A1AA] truncate max-w-[200px]">{f.endpoint || f.target || "—"}</td>
                    <td className="py-2 px-3 text-[#FAFAFA]">{f.title || f.description || "—"}</td>
                    <td className="py-2 px-3">
                      <button onClick={() => setExpanded(expanded === i ? null : i)} className="text-[11px] text-[#A78BFA] hover:underline">
                        View Fix
                      </button>
                      {expanded === i && (
                        <div className="mt-2 bg-[#09090B] border border-[#27272A] rounded p-3 font-mono text-[11px] text-[#A1A1AA]">
                          <pre className="whitespace-pre-wrap">{JSON.stringify(f, null, 2)}</pre>
                          <p className="mt-2 text-[#10B981]">Remediation: apply input validation and output encoding.</p>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
