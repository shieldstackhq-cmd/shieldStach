"use client";

import { apiBase, authFetch, getToken } from "../../lib/auth-client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API = apiBase();

const FRAMEWORKS = [
  { key: "soc2", label: "SOC 2" },
  { key: "hipaa", label: "HIPAA" },
  { key: "gdpr", label: "GDPR" },
  { key: "iso27001", label: "ISO 27001" },
  { key: "pci", label: "PCI DSS" },
  { key: "nist", label: "NIST CSF" },
];

type Tab = "overview" | "compliance" | "scans" | "questionnaire" | "vendors" | "ai" | "export";

const NAV_ITEMS: { key: Tab; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "compliance", label: "Compliance" },
  { key: "scans", label: "Scans" },
  { key: "questionnaire", label: "Questionnaire" },
  { key: "vendors", label: "Vendors" },
  { key: "ai", label: "AI Inventory" },
  { key: "export", label: "Export" },
];

type Me = {
  tenantId: string;
  name: string | null;
  slug: string | null;
  plan: string;
  role: string;
  email: string | null;
  auditor_expires_at: string | null;
};

type Score = {
  overall: number;
  breakdown?: Record<string, number>;
  evidence?: Record<string, unknown>;
};

type Coverage = { framework: string; label: string; coverage_pct: number; controls_with_evidence: number; total_controls: number };
type Scan = { id: string; target_url?: string; status?: string; created_at?: string; findings?: unknown };
type Review = { id: string; question_text: string; answer_text: string; status: string; reviewed_at?: string };
type Task = { id: string; framework: string; task_name: string; status: string; evidence_url?: string | null };
type Vendor = { id: string; name: string; domain: string; category?: string; risk_level?: string };
type AiSystem = { id: string; name: string; provider: string; model?: string; agent_type?: string };

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function parseFindings(raw: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(raw)) return raw as Array<Record<string, unknown>>;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

async function downloadCsv(url: string, filename: string) {
  const res = await authFetch(url, { headers: {} });
  if (!res.ok) return;
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
}

export default function AuditorWorkspacePage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [me, setMe] = useState<Me | null>(null);
  const [score, setScore] = useState<Score | null>(null);
  const [coverage, setCoverage] = useState<Coverage[]>([]);
  const [scans, setScans] = useState<Scan[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskFramework, setTaskFramework] = useState("soc2");
  const [selectedScan, setSelectedScan] = useState<Scan | null>(null);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [aiSystems, setAiSystems] = useState<AiSystem[]>([]);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);

  const loadCore = useCallback(async () => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    try {
      const meRes = await authFetch(`${API}/api/tenants/me`, { headers: {} });
      if (!meRes.ok) throw new Error("unauthorized");
      const meData: Me = await meRes.json();
      if (meData.role !== "auditor") {
        router.replace("/dashboard");
        return;
      }
      setMe(meData);

      const [scoreRes, scansRes, reviewsRes, coverageResults] = await Promise.all([
        authFetch(`${API}/api/trust/score`, { headers: {} }),
        authFetch(`${API}/api/scans`, { headers: {} }),
        authFetch(`${API}/api/questionnaire/reviews?status=approved`, { headers: {} }),
        Promise.all(
          FRAMEWORKS.map(async (fw) => {
            try {
              const res = await authFetch(`${API}/api/compliance/coverage?framework=${fw.key}`, { headers: {} });
              if (!res.ok) return null;
              const data = await res.json();
              return {
                framework: fw.key,
                label: fw.label,
                coverage_pct: Number(data?.coverage_pct ?? 0),
                controls_with_evidence: Number(data?.controls_with_evidence ?? 0),
                total_controls: Number(data?.total_controls ?? 0),
              } as Coverage;
            } catch {
              return null;
            }
          })
        ),
      ]);
      if (scoreRes.ok) setScore(await scoreRes.json());
      if (scansRes.ok) {
        const s = await scansRes.json();
        setScans(Array.isArray(s) ? s : []);
      }
      if (reviewsRes.ok) {
        const r = await reviewsRes.json();
        setReviews(Array.isArray(r) ? r : []);
      }
      setCoverage(coverageResults.filter((c): c is Coverage => c !== null));
      setReady(true);
    } catch {
      localStorage.removeItem("token");
      localStorage.removeItem("auditor_mode");
      router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    loadCore();
  }, [loadCore]);

  useEffect(() => {
    if (!ready) return;
    if (tab === "compliance") {
      authFetch(`${API}/api/compliance/tasks?framework=${taskFramework}`, { headers: {} })
        .then((r) => (r.ok ? r.json() : []))
        .then((d) => setTasks(Array.isArray(d) ? d : []))
        .catch(() => setTasks([]));
    }
    if (tab === "vendors") {
      authFetch(`${API}/api/vendors`, { headers: {} })
        .then((r) => (r.ok ? r.json() : []))
        .then((d) => setVendors(Array.isArray(d) ? d : []))
        .catch(() => setVendors([]));
    }
    if (tab === "ai") {
      authFetch(`${API}/api/ai-systems`, { headers: {} })
        .then((r) => (r.ok ? r.json() : []))
        .then((d) => setAiSystems(Array.isArray(d) ? d : []))
        .catch(() => setAiSystems([]));
    }
  }, [tab, ready, taskFramework]);

  const openScan = async (scan: Scan) => {
    if (selectedScan?.id === scan.id) {
      setSelectedScan(null);
      return;
    }
    setSelectedScan(scan);
    try {
      const res = await authFetch(`${API}/api/scans/${scan.id}`, { headers: {} });
      if (res.ok) {
        const detail: Scan = await res.json();
        setSelectedScan(detail);
      }
    } catch {
      // fail-open: keep list row detail
    }
  };

  const logout = async () => {
    try {
      await authFetch(`${API}/api/auth/logout`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    } catch {
      // fail-open: clear local session anyway
    }
    localStorage.removeItem("token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("auditor_mode");
    router.replace("/login");
  };

  if (!me) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#09090B] text-[#FAFAFA]">
        <div className="text-sm text-white/60">{error || "Loading auditor room…"}</div>
      </div>
    );
  }

  const recentScans = scans.slice(0, 5);
  const overall = Number(score?.overall ?? 0);
  const dash = (overall / 100) * 327;

  return (
    <div className="flex min-h-screen w-full bg-[#09090B] text-[#FAFAFA]">
      <aside className="fixed left-0 top-0 z-40 flex h-screen w-60 flex-col border-r border-white/[0.08] bg-[#09090B]">
        <div className="mb-4 flex h-14 items-center border-b border-white/[0.08] px-4">
          <span className="font-[var(--font-instrument-serif)] text-xl tracking-tight">
            Shield<span className="italic text-[#A78BFA]">X</span>
          </span>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-4" aria-label="Auditor">
          <p className="mb-2 px-3 text-[10px] uppercase tracking-[0.2em] text-white/60">Auditor room</p>
          {NAV_ITEMS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                tab === item.key
                  ? "border-l-2 border-[#7C3AED] bg-[#7C3AED]/15 text-[#F5F3EF]"
                  : "text-white/60 hover:bg-white/5 hover:text-[#F5F3EF]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="border-t border-white/[0.08] p-3">
          <button
            type="button"
            onClick={logout}
            className="w-full rounded-lg px-3 py-2 text-left text-sm text-white/60 transition-colors hover:bg-white/5 hover:text-[#F5F3EF]"
          >
            Log out
          </button>
        </div>
      </aside>

      <div className="ml-60 flex min-h-screen flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-[#FAFAFA]">{me.name || "Tenant"}</span>
            <span className="rounded-full border border-[#A78BFA]/40 bg-[#A78BFA]/10 px-2.5 py-1 text-[10px] font-medium uppercase tracking-widest text-[#A78BFA]">
              AUDITOR
            </span>
          </div>
          <span className="text-xs text-[#A1A1AA]">
            Read-only access — expires {formatDate(me.auditor_expires_at)}
          </span>
        </header>

        <main className="flex-1 space-y-6 px-6 py-6">
          {error && <p className="text-xs text-[#F87171]">{error}</p>}

          {tab === "overview" && (
            <>
              <div>
                <p className="mb-2 text-[11px] uppercase tracking-[0.2em] text-[#A78BFA]">Overview</p>
                <h1 className="mb-1 text-[clamp(2rem,4vw,2.6rem)] font-semibold leading-[1.05] tracking-[-0.02em]">
                  Evidence summary
                </h1>
                <p className="text-sm text-[#A1A1AA]">
                  Read-only evidence view. All data is scoped to this tenant.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-lg border border-[#27272A] bg-[#111115] p-5">
                  <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">Trust Score</p>
                  <div className="flex items-center justify-center py-2">
                    <div className="relative h-32 w-32">
                      <svg viewBox="0 0 120 120" className="-rotate-90 h-full w-full">
                        <circle cx="60" cy="60" r="52" fill="none" stroke="#27272A" strokeWidth="8" />
                        <circle
                          cx="60"
                          cy="60"
                          r="52"
                          fill="none"
                          stroke="#7C3AED"
                          strokeWidth="8"
                          strokeDasharray={`${dash} 327`}
                          strokeLinecap="square"
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="font-mono text-2xl text-[#FAFAFA]">{overall}%</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-[#27272A] bg-[#111115] p-5 md:col-span-2">
                  <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">
                    Compliance coverage
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {coverage.map((item) => (
                      <div key={item.framework}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="text-[#FAFAFA]">{item.label}</span>
                          <span className="font-mono text-[#A78BFA]">{item.coverage_pct}%</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-sm bg-[#27272A]">
                          <div className="h-full bg-[#7C3AED]" style={{ width: `${item.coverage_pct}%` }} />
                        </div>
                      </div>
                    ))}
                    {coverage.length === 0 && (
                      <p className="text-xs text-[#A1A1AA]">No coverage data yet.</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-[#27272A] bg-[#111115] p-5">
                  <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">Recent scans</p>
                  {recentScans.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[#A1A1AA]">No scans yet.</p>
                  ) : (
                    <div className="space-y-1">
                      {recentScans.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between border-b border-[#27272A] py-2 text-xs last:border-0"
                        >
                          <span className="truncate font-mono text-[#FAFAFA]">
                            {s.target_url || "unknown"}
                          </span>
                          <span className="text-[#A1A1AA]">{formatDate(s.created_at)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-lg border border-[#27272A] bg-[#111115] p-5">
                  <p className="mb-2 text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">
                    Approved questionnaire answers
                  </p>
                  <p className="font-mono text-3xl text-[#FAFAFA]">{reviews.length}</p>
                  <p className="mb-4 mt-1 text-xs text-[#A1A1AA]">Approved by the tenant before sharing.</p>
                  <button
                    type="button"
                    onClick={() => downloadCsv(`${API}/api/audit/export?format=csv`, "shieldx-audit-export.csv")}
                    className="rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#8B5CF6]"
                  >
                    Export evidence pack (CSV)
                  </button>
                </div>
              </div>
            </>
          )}

          {tab === "compliance" && (
            <div className="space-y-4">
              <h1 className="text-2xl font-semibold tracking-[-0.02em]">Compliance tasks</h1>
              <div className="flex flex-wrap gap-2">
                {FRAMEWORKS.map((fw) => (
                  <button
                    key={fw.key}
                    type="button"
                    onClick={() => setTaskFramework(fw.key)}
                    className={`rounded-full px-3 py-1.5 text-xs transition-colors ${
                      taskFramework === fw.key
                        ? "bg-[#A78BFA] text-[#0A0A0A]"
                        : "border border-white/10 text-[#A1A1AA] hover:text-[#FAFAFA]"
                    }`}
                  >
                    {fw.label}
                  </button>
                ))}
              </div>
              <div className="rounded-lg border border-[#27272A] bg-[#111115] p-5">
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="border-b border-[#27272A] text-[11px] uppercase tracking-widest text-[#A1A1AA]">
                      <th className="px-2 py-2 text-left">Task</th>
                      <th className="px-2 py-2 text-left">Status</th>
                      <th className="px-2 py-2 text-left">Evidence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tasks.map((t) => (
                      <tr key={t.id} className="border-b border-[#27272A] last:border-0">
                        <td className="px-2 py-2 text-[#FAFAFA]">{t.task_name}</td>
                        <td className="px-2 py-2 font-mono text-[11px] text-[#A1A1AA]">{t.status}</td>
                        <td className="px-2 py-2">
                          {t.evidence_url ? (
                            <a
                              href={t.evidence_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#A78BFA] hover:underline"
                            >
                              Evidence link
                            </a>
                          ) : (
                            <span className="text-[#A1A1AA]">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {tasks.length === 0 && (
                      <tr>
                        <td colSpan={3} className="px-2 py-6 text-center text-xs text-[#A1A1AA]">
                          No tasks for this framework yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "scans" && (
            <div className="space-y-4">
              <h1 className="text-2xl font-semibold tracking-[-0.02em]">Scans</h1>
              <div className="rounded-lg border border-[#27272A] bg-[#111115] p-5">
                {scans.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#A1A1AA]">No scans yet.</p>
                ) : (
                  <div className="space-y-1">
                    {scans.map((s) => {
                      const findings = parseFindings(s.findings);
                      return (
                        <div key={s.id} className="border-b border-[#27272A] last:border-0">
                          <button
                            type="button"
                            onClick={() => openScan(s)}
                            className="flex w-full items-center justify-between gap-3 py-3 text-left text-[13px] hover:bg-[#18181F]"
                          >
                            <span className="truncate font-mono text-[#FAFAFA]">
                              {s.target_url || "unknown"}
                            </span>
                            <span className="flex items-center gap-4 text-[11px] text-[#A1A1AA]">
                              <span>{findings.length} findings</span>
                              <span>{formatDate(s.created_at)}</span>
                            </span>
                          </button>
                          {selectedScan?.id === s.id && (
                            <div className="mb-3 rounded-lg border border-[#27272A] bg-[#09090B] p-4">
                              <p className="mb-2 text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">
                                Scan detail (read-only)
                              </p>
                              {parseFindings(selectedScan.findings).length === 0 ? (
                                <p className="text-xs text-[#A1A1AA]">No findings recorded.</p>
                              ) : (
                                <ul className="space-y-2">
                                  {parseFindings(selectedScan.findings).map((f, i) => (
                                    <li key={i} className="text-xs text-[#FAFAFA]">
                                      <span className="font-mono text-[#A78BFA]">
                                        {String(f.owasp_category || f.severity || "finding")}
                                      </span>
                                      {" — "}
                                      {String(f.title || f.endpoint || f.evidence || "Finding")}
                                      {f.fix ? ` · Fix: ${String(f.fix)}` : ""}
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === "questionnaire" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-2xl font-semibold tracking-[-0.02em]">Approved answers</h1>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      `${API}/api/questionnaire/reviews/export?status=approved&format=csv`,
                      "questionnaire-approved.csv"
                    )
                  }
                  className="rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#8B5CF6]"
                >
                  Export CSV
                </button>
              </div>
              <div className="rounded-lg border border-[#27272A] bg-[#111115] p-5">
                {reviews.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#A1A1AA]">No approved answers yet.</p>
                ) : (
                  <ul className="space-y-4">
                    {reviews.map((r) => (
                      <li key={r.id} className="border-b border-[#27272A] pb-4 last:border-0 last:pb-0">
                        <p className="text-[13px] font-medium text-[#FAFAFA]">{r.question_text}</p>
                        <p className="mt-1 text-xs leading-relaxed text-[#A1A1AA]">{r.answer_text}</p>
                        <p className="mt-2 text-[10px] uppercase tracking-widest text-[#A78BFA]">
                          {r.status} · {formatDate(r.reviewed_at)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {tab === "vendors" && (
            <div className="space-y-4">
              <h1 className="text-2xl font-semibold tracking-[-0.02em]">Vendors</h1>
              <div className="rounded-lg border border-[#27272A] bg-[#111115] p-5">
                {vendors.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#A1A1AA]">No vendors recorded.</p>
                ) : (
                  <table className="w-full text-[13px]">
                    <thead>
                      <tr className="border-b border-[#27272A] text-[11px] uppercase tracking-widest text-[#A1A1AA]">
                        <th className="px-2 py-2 text-left">Name</th>
                        <th className="px-2 py-2 text-left">Domain</th>
                        <th className="px-2 py-2 text-left">Risk</th>
                      </tr>
                    </thead>
                    <tbody>
                      {vendors.map((v) => (
                        <tr key={v.id} className="border-b border-[#27272A] last:border-0">
                          <td className="px-2 py-2 text-[#FAFAFA]">{v.name}</td>
                          <td className="px-2 py-2 font-mono text-xs text-[#A1A1AA]">{v.domain}</td>
                          <td className="px-2 py-2 text-xs text-[#A1A1AA]">{v.risk_level || "unknown"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {tab === "ai" && (
            <div className="space-y-4">
              <h1 className="text-2xl font-semibold tracking-[-0.02em]">AI Inventory</h1>
              <div className="rounded-lg border border-[#27272A] bg-[#111115] p-5">
                {aiSystems.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#A1A1AA]">No AI systems recorded.</p>
                ) : (
                  <table className="w-full text-[13px]">
                    <thead>
                      <tr className="border-b border-[#27272A] text-[11px] uppercase tracking-widest text-[#A1A1AA]">
                        <th className="px-2 py-2 text-left">Name</th>
                        <th className="px-2 py-2 text-left">Provider</th>
                        <th className="px-2 py-2 text-left">Type</th>
                      </tr>
                    </thead>
                    <tbody>
                      {aiSystems.map((s) => (
                        <tr key={s.id} className="border-b border-[#27272A] last:border-0">
                          <td className="px-2 py-2 text-[#FAFAFA]">{s.name}</td>
                          <td className="px-2 py-2 text-xs text-[#A1A1AA]">{s.provider}</td>
                          <td className="px-2 py-2 text-xs text-[#A1A1AA]">{s.agent_type || "model"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {tab === "export" && (
            <div className="space-y-4">
              <h1 className="text-2xl font-semibold tracking-[-0.02em]">Export</h1>
              <p className="text-sm text-[#A1A1AA]">
                Read-only exports for the auditor. Downloads are scoped to this tenant.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => downloadCsv(`${API}/api/audit/export?format=csv`, "shieldx-audit-export.csv")}
                  className="rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#8B5CF6]"
                >
                  Download audit log CSV
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      `${API}/api/questionnaire/reviews/export?status=approved&format=csv`,
                      "questionnaire-approved.csv"
                    )
                  }
                  className="rounded-lg border border-[#27272A] px-4 py-2 text-sm font-medium text-[#FAFAFA] transition-colors hover:border-[#7C3AED]"
                >
                  Download approved answers CSV
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
