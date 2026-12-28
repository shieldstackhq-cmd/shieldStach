"use client";

import { apiBase, authFetch, getToken } from "../../lib/auth-client";

import { useState, useEffect } from "react";
import Badge from "../../components/dashboard/Badge";

const API = apiBase();

export default function DashboardPage() {
  const [token, setToken] = useState("");
  const [scans, setScans] = useState<any[]>([]);
  const [tenantSlug, setTenantSlug] = useState("");
  const [publicTrust, setPublicTrust] = useState(false);
  const [guidedMode, setGuidedMode] = useState(false);
  const [showFull, setShowFull] = useState(false);

  useEffect(() => {
    const t = getToken();
    if (t) {
      setToken(t);
      authFetch(`${API}/api/scans`, { headers: {} })
        .then((r) => r.json())
        .then((d: any[]) => setScans(Array.isArray(d) ? d : []))
        .catch(() => {});
      authFetch(`${API}/api/tenants/me`, { headers: {} })
        .then((r) => r.json())
        .then((d: any) => {
          setGuidedMode(d.guided_mode === true);
          setTenantSlug(d.slug || "");
          setPublicTrust(d.public_trust === true);
        })
        .catch(() => {});
    }
  }, []);

  const trustScore = 0;
  const progress = [
    { label: "Scan", value: 0 },
    { label: "Questionnaire", value: 0 },
    { label: "Compliance", value: 0 },
    { label: "Remediation", value: 0 },
  ];

  if (guidedMode && !showFull) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA] mb-2">Overview</p>
          <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.02em] text-[#FAFAFA] leading-[1.05] mb-2">Dashboard</h1>
          <p className="text-[15px] text-[#A1A1AA] leading-relaxed">Your security posture at a glance.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-4">Trust Score</p>
            <div className="flex items-center justify-center py-6">
              <div className="relative w-32 h-32">
                <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#27272A" strokeWidth="8" />
                  <circle cx="60" cy="60" r="52" fill="none" stroke="#7C3AED" strokeWidth="8" strokeDasharray={`${(trustScore / 100) * 327} 327`} strokeLinecap="square" />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-mono text-3xl text-[#FAFAFA]">{trustScore}%</span>
                </div>
              </div>
            </div>
            <p className="text-[12px] text-[#A1A1AA] text-center mt-4">Run your first scan to generate a Trust Score.</p>
            <div className="mt-4 text-center">
              <a href="/dashboard/scans" className="text-[12px] text-[#A78BFA] hover:underline">Run your first scan →</a>
            </div>
          </div>
          <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5 flex items-center justify-center">
            <div className="text-center">
              <p className="text-[14px] text-[#FAFAFA] mb-1">No open actions</p>
              <p className="text-[12px] text-[#A1A1AA]">Great work, nothing needs attention right now.</p>
            </div>
          </div>
        </div>
        <div className="flex justify-center">
          <button onClick={() => setShowFull(true)} className="px-4 py-2 rounded-lg bg-[#7C3AED] text-white text-sm font-medium hover:bg-[#8B5CF6] transition-colors">
            Show full dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA] mb-2">Overview</p>
        <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.02em] text-[#FAFAFA] leading-[1.05] mb-2">Dashboard</h1>
        <p className="text-[15px] text-[#A1A1AA] leading-relaxed">Your security posture at a glance.</p>
      </div>

      {/* Row 1: 2 equal cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Trust Score Card */}
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-4">Trust Score</p>
          <div className="flex items-center gap-6">
            <div className="relative w-28 h-28 shrink-0">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle cx="60" cy="60" r="52" fill="none" stroke="#27272A" strokeWidth="8" />
                <circle cx="60" cy="60" r="52" fill="none" stroke="#7C3AED" strokeWidth="8" strokeDasharray={`${(trustScore / 100) * 327} 327`} strokeLinecap="square" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-mono text-2xl text-[#FAFAFA]">{trustScore}%</span>
              </div>
            </div>
            <div className="flex-1 space-y-3">
              {progress.map((p) => (
                <div key={p.label}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[12px] text-[#A1A1AA]">{p.label}</span>
                    <span className="font-mono text-[12px] text-[#FAFAFA]">{p.value}%</span>
                  </div>
                  <div className="h-1.5 bg-[#27272A] rounded-sm overflow-hidden">
                    <div className="h-full bg-[#7C3AED]" style={{ width: `${p.value}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-4">
            <a href="/dashboard/scans" className="text-[12px] text-[#A78BFA] hover:underline">Run your first scan →</a>
          </div>
        </div>

        {/* Action Center Card */}
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5 flex items-center justify-center">
          <div className="text-center">
            <p className="text-[14px] text-[#FAFAFA] mb-1">No open actions</p>
            <p className="text-[12px] text-[#A1A1AA]">Great work, nothing needs attention right now.</p>
          </div>
        </div>
      </div>

      {/* Row 2: Findings by Severity (full width) */}
      <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-4">Findings by Severity</p>
        <div className="flex flex-col md:flex-row gap-6">
          <div className="flex gap-6">
            <div>
              <p className="text-[11px] text-[#A1A1AA] mb-1">Confirmed</p>
              <p className="font-mono text-2xl text-[#FAFAFA]">0</p>
            </div>
            <div>
              <p className="text-[11px] text-[#A1A1AA] mb-1">Candidates (review)</p>
              <p className="font-mono text-2xl text-[#FAFAFA]">0</p>
            </div>
          </div>
          <div className="flex-1">
            <div className="h-3 bg-[#27272A] rounded-sm overflow-hidden flex">
              <div className="bg-[#EF4444]" style={{ width: "0%" }} />
              <div className="bg-[#F97316]" style={{ width: "0%" }} />
              <div className="bg-[#EAB308]" style={{ width: "0%" }} />
              <div className="bg-[#71717A]" style={{ width: "0%" }} />
            </div>
            <div className="flex gap-3 mt-3 flex-wrap">
              <Badge variant="critical">CRITICAL 0</Badge>
              <Badge variant="high">HIGH 0</Badge>
              <Badge variant="medium">MEDIUM 0</Badge>
              <Badge variant="low">LOW 0</Badge>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Recent Scans + Evidence Timeline */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Recent Scans */}
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">Recent Scans</p>
            <a href="/dashboard/scans" className="text-[12px] text-[#A78BFA] hover:underline">View all →</a>
          </div>
          {scans.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-[13px] text-[#A1A1AA] mb-2">No scans yet</p>
              <a href="/dashboard/scans" className="text-[12px] text-[#A78BFA] hover:underline">Run your first scan →</a>
            </div>
          ) : (
            <div className="space-y-1">
              {scans.slice(0, 5).map((s, i) => (
                <div key={i} className="flex items-center justify-between py-3 border-b border-[#27272A] last:border-0 hover:bg-[#18181F] -mx-2 px-2 rounded transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <Badge variant={s.status === "completed" ? "passed" : "default"}>{s.status === "completed" ? "PASSED" : "RUNNING"}</Badge>
                    <span className="font-mono text-[12px] text-[#FAFAFA] truncate">{s.targetUrl || s.target_url || "unknown"}</span>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="font-mono text-[11px] text-[#A1A1AA]">{s.findings?.length || 0} findings</span>
                    <span className="text-[11px] text-[#A1A1AA]">{new Date(s.created_at || Date.now()).toLocaleDateString()}</span>
                    <a href={`/dashboard/scans/detail?id=${s.id}`} className="text-[11px] text-[#A78BFA] hover:underline">View report →</a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Evidence Timeline */}
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">Evidence Timeline</p>
            <a href="/dashboard/trust" className="text-[12px] text-[#A78BFA] hover:underline">View all →</a>
          </div>
          <div className="py-8 text-center">
            <p className="text-[13px] text-[#A1A1AA] mb-1">No evidence yet</p>
            <p className="text-[12px] text-[#A1A1AA]">Evidence will appear here as you run scans and complete compliance tasks.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
