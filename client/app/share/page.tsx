"use client";

import { apiBase } from "../../lib/auth-client";

import { useEffect, useState } from "react";
import { Nav } from "../../components/Nav";
import { Footer } from "../../components/Footer";

const API = apiBase();

export default function SharePage() {
  const [token, setToken] = useState("");
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const parts = window.location.pathname.split("/").filter(Boolean);
    // parts: ['share', '<token>']
    const t = parts.length >= 2 ? parts[1] : "";
    setToken(t);
  }, []);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      setData(null);
      try {
        const res = await fetch(`${API}/api/share/${encodeURIComponent(token)}`);
        if (res.status === 404) {
          if (!cancelled) setError("This share link is not available. It may have expired or been revoked.");
        } else if (!res.ok) {
          if (!cancelled) setError("Share package not available.");
        } else {
          const json = await res.json();
          if (!cancelled) setData(json);
        }
      } catch {
        if (!cancelled) setError("Network error while loading.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [token]);

  const downloadPdf = () => {
    window.open(`${API}/api/share/${encodeURIComponent(token)}/pdf`, "_blank");
  };

  return (
    <main className="min-h-screen w-full bg-[#0A0A0A]">
      <div className="grid gap-2 p-2">
        <section className="rounded-[30px] bg-[#0D0D12] px-5 pb-10 pt-3 text-white sm:px-8 sm:pb-14">
          <Nav />
          <div className="pt-8">
            <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-[#A78BFA]">SHARED REVIEW PACKAGE</p>
            {loading && <p className="text-sm text-[#A78BFA]">Loading…</p>}
            {error && (
              <p className="max-w-[60ch] rounded-[22px] border border-white/10 bg-[#14141A] p-5 text-sm leading-relaxed text-white/70">
                {error}
              </p>
            )}
            {data && (
              <>
                <h1 className="mb-2 font-display text-[clamp(2.2rem,4.2vw,3.6rem)] leading-[1.02] tracking-[-0.02em]">
                  {data.tenant?.name}
                </h1>
                <p className="mb-6 text-sm text-white/60">/{data.tenant?.slug} · generated {new Date(data.generated_at).toLocaleDateString()}</p>
                <p className="mb-8 max-w-[60ch] text-[15px] leading-relaxed text-white/60">
                  Expires {new Date(data.expires_at).toLocaleDateString()}.
                </p>

                <div className="mb-6 flex flex-wrap gap-3">
                  <button onClick={downloadPdf} className="rounded-full bg-[#F5F3EF] px-6 py-3 text-sm font-medium text-[#0A0A0A] transition hover:bg-white">
                    Download PDF
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">Trust Score</p>
                    <p className="mt-2 font-display text-4xl">{data.trust_score?.overall ?? 0}/100</p>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-white/60">
                      <span>Scan: {data.trust_score?.breakdown?.scan ?? 0}</span>
                      <span>Questionnaire: {data.trust_score?.breakdown?.questionnaire ?? 0}</span>
                      <span>Compliance: {data.trust_score?.breakdown?.compliance ?? 0}</span>
                      <span>Remediation: {data.trust_score?.breakdown?.remediation ?? 0}</span>
                    </div>
                  </div>

                  <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">Scan Summary</p>
                    <p className="mt-2 text-sm">Status: {data.scan_summary?.status}</p>
                    <div className="mt-2 grid grid-cols-4 gap-2 text-xs text-white/60">
                      <span>C: {data.scan_summary?.critical ?? 0}</span>
                      <span>H: {data.scan_summary?.high ?? 0}</span>
                      <span>M: {data.scan_summary?.medium ?? 0}</span>
                      <span>L: {data.scan_summary?.low ?? 0}</span>
                    </div>
                  </div>

                  <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">Compliance</p>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-sm text-white/70">
                      <span>SOC 2: {data.compliance?.soc2_pct ?? 0}%</span>
                      <span>ISO 27001: {data.compliance?.iso27001_pct ?? 0}%</span>
                      <span>PCI: {data.compliance?.pci_pct ?? 0}%</span>
                      <span>NIST: {data.compliance?.nist_pct ?? 0}%</span>
                    </div>
                  </div>

                  <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">AI Inventory</p>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-sm text-white/70">
                      <span>Total: {data.ai_inventory?.total_systems ?? 0}</span>
                      <span>PII: {data.ai_inventory?.systems_processing_pii ?? 0}</span>
                      <span>No human review: {data.ai_inventory?.systems_without_human_review ?? 0}</span>
                      <span>No logging: {data.ai_inventory?.systems_without_logging ?? 0}</span>
                    </div>
                  </div>
                </div>

                {Array.isArray(data.approved_questionnaire_answers) && data.approved_questionnaire_answers.length > 0 && (
                  <div className="mt-6 rounded-[22px] border border-white/10 bg-[#14141A] p-6">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">Approved Questionnaire Answers</p>
                    <div className="mt-4 space-y-4">
                      {data.approved_questionnaire_answers.map((qa: any, i: number) => (
                        <div key={i} className="border-b border-white/5 pb-3 last:border-b-0">
                          <p className="text-sm font-medium text-white/80">{qa.question}</p>
                          <p className="mt-1 text-sm text-white/60">{qa.answer}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-6 rounded-[22px] border border-white/10 bg-[#14141A] p-5 text-xs leading-relaxed text-white/60">
                  <p>{data.disclaimer}</p>
                  <p className="mt-2">
                    This share link was generated by {data.tenant?.name} using ShieldX. ShieldX does not verify the truth of any answer in this package. Approved questionnaire answers were marked approved by the tenant. Scan findings were produced by automated fetch-based checks and do not constitute a penetration test.
                  </p>
                </div>
              </>
            )}
          </div>
        </section>
      </div>
      <Footer />
    </main>
  );
}
