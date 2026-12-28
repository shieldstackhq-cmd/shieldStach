"use client";

import { apiBase } from "../../lib/auth-client";

import { useEffect, useState } from "react";
import { Nav } from "../../components/Nav";
import { Footer } from "../../components/Footer";

const API = apiBase();

type TrustCenterData = {
  tenant: { name: string; slug: string };
  trust_score: number;
  scan: {
    status: string | null;
    completed_at: string | null;
    finding_counts: { critical: number; high: number; medium: number; low: number; total: number };
  };
  questionnaire: { answers: number };
  compliance: { done: number; total: number };
  scans_total: number;
  generated_at: string;
};

export default function TrustPage() {
  const [slug, setSlug] = useState("");
  const [input, setInput] = useState("");
  const [data, setData] = useState<TrustCenterData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [dirItems, setDirItems] = useState<any[]>([]);
  const [dirLoading, setDirLoading] = useState(false);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    // Support both /trust?tenant=slug and /trust/slug (via _redirects)
    const params = new URLSearchParams(window.location.search);
    let initial = (params.get("tenant") || params.get("slug") || "").trim().toLowerCase();
    if (!initial) {
      const parts = window.location.pathname.split("/").filter(Boolean);
      // parts: ['trust', 'slug']
      if (parts.length >= 2 && parts[0] === "trust") {
        initial = parts[1].toLowerCase();
      }
    }
    if (initial) {
      setInput(initial);
      setSlug(initial);
    }
    const isPreview = params.get("preview") === "1";
    if (isPreview) setPreview(true);
  }, []);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      setData(null);
      try {
        const res = await fetch(`${API}/api/trust/public/${encodeURIComponent(slug)}`);
        if (res.status === 404) {
          if (!cancelled) setError("This Trust Center is not available. The tenant may not have opted in, or the link is wrong.");
        } else if (!res.ok) {
          if (!cancelled) setError("Trust Center not available.");
        } else {
          const json = await res.json();
          if (!cancelled) setData(json);
        }
      } catch {
        if (!cancelled) setError("Network error while loading Trust Center.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (slug !== "directory") return;
    let cancelled = false;
    const load = async () => {
      setDirLoading(true);
      try {
        const res = await fetch(`${API}/api/trust/public/directory?limit=50`);
        if (res.ok) {
          const json = await res.json();
          if (!cancelled) setDirItems(json.items || []);
        }
      } catch {
        // ignore
      } finally {
        if (!cancelled) setDirLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [slug]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = input.trim().toLowerCase();
    if (!cleaned) return;
    setSlug(cleaned);
    // Keep the link shareable via query param.
    window.history.replaceState(null, "", `/trust?tenant=${encodeURIComponent(cleaned)}`);
  };

  if (slug === "directory") {
    return (
      <main className="min-h-screen w-full bg-[#0A0A0A]">
        <div className="grid gap-2 p-2">
          <section className="rounded-[30px] bg-[#0D0D12] px-5 pb-10 pt-3 text-white sm:px-8 sm:pb-14">
            <Nav />
            <div className="pt-8">
              <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-[#A78BFA]">Trust Directory</p>
              <h1 className="mb-4 font-display text-[clamp(2.2rem,4.2vw,3.6rem)] leading-[1.02] tracking-[-0.02em]">
                Verified tenants
              </h1>
              <p className="mb-8 text-sm text-white/60">
                Tenants who have opted into public trust. Sorted by overall trust score.
              </p>
              {dirLoading && <p className="text-sm text-[#A78BFA]">Loading…</p>}
              {!dirLoading && dirItems.length === 0 && (
                <p className="mt-8 text-white/60">No verified companies yet.</p>
              )}
              {!dirLoading && dirItems.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {dirItems.map((it: any) => (
                    <div key={it.slug} className="rounded-[22px] border border-white/10 bg-[#14141A] p-4 text-white">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm uppercase tracking-[0.1em] text-white/60">{it.name}</p>
                          <p className="font-medium">{it.slug}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-display text-2xl font-bold" style={{ color: "#A78BFA" }}>{it.score}</p>
                          <p className="text-xs text-white/60">Score</p>
                        </div>
                      </div>
                      <a href={`/trust/${it.slug}`} className="mt-2 text-sm text-[#A78BFA] hover:underline">
                        View Trust Center
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
        <Footer />
      </main>
    );
  }

  return (
    <main className="min-h-screen w-full bg-[#0A0A0A]">
      <div className="grid gap-2 p-2">
        <section className="rounded-[30px] bg-[#0D0D12] px-5 pb-10 pt-3 text-white sm:px-8 sm:pb-14">
          <Nav />

          <div className="pt-8">
            <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-[#A78BFA]">TRUST CENTER</p>
            <h1 className="mb-4 font-display text-[clamp(2.2rem,4.2vw,3.6rem)] leading-[1.02] tracking-[-0.02em]">
              Shared security evidence.
            </h1>
            <p className="mb-8 max-w-[60ch] text-[15px] leading-relaxed text-white/60">
              Tenant-shared counts only: latest scan status, questionnaire answer count, and compliance task progress. No endpoints, findings, or PII are shown.
            </p>

            <form onSubmit={submit} className="mb-8 flex max-w-[520px] flex-col gap-3 sm:flex-row">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tenant slug (e.g. acme)"
                aria-label="Tenant slug"
                className="flex-1 rounded-full border border-white/10 bg-[#0A0A0A] px-4 py-3 text-sm text-white placeholder-white/30 focus:border-[#A78BFA] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-full bg-[#F5F3EF] px-6 py-3 text-sm font-medium text-[#0A0A0A] transition hover:bg-white"
              >
                View Trust Center
              </button>
            </form>

            {!slug && (
              <p className="text-sm text-white/60">Enter a tenant slug, or open the public link shared by the tenant (for example /trust?tenant=acme).</p>
            )}
            {loading && <p className="text-sm text-[#A78BFA]">Loading…</p>}
            {error && (
              <p className="max-w-[60ch] rounded-[22px] border border-white/10 bg-[#14141A] p-5 text-sm leading-relaxed text-white/70">
                {error}
              </p>
            )}

            <div className={`mb-4 rounded-[22px] border border-[#A78BFA]/30 bg-[#A78BFA]/10 px-4 py-3 text-sm text-[#A78BFA] ${preview ? "" : "hidden"}`}>
              <p className="font-medium">This is what your buyer sees. Share this link: https://shieldex.dev/trust?tenant={slug}</p>
              <div className="mt-2 flex gap-3">
                <button
                  onClick={() => navigator.clipboard.writeText(`https://shieldex.dev/trust?tenant=${slug}`)}
                  className="rounded-full bg-[#A78BFA] px-4 py-2 text-xs font-medium text-[#0A0A0A] transition hover:bg-[#C4B5FD]"
                >
                  Copy link
                </button>
                <a
                  href={`mailto:?subject=Security%20review%20%E2%80%94%20our%20Trust%20Center&body=Here%20is%20our%20Trust%20Center%3A%20https%3A%2F%2Fshieldex.dev%2Ftrust%3Ftenant%3D${slug}`}
                  className="rounded-full border border-[#A78BFA]/30 px-4 py-2 text-xs text-[#A78BFA] transition hover:bg-[#A78BFA]/20"
                >
                  Send to buyer
                </a>
              </div>
            </div>
            {data && (
              <div className="grid gap-2">
                <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6 sm:p-8">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-white/60">Tenant</p>
                  <p className="mt-1 font-display text-3xl">{data.tenant.name}</p>
                  <p className="mt-1 text-sm text-white/60">/{data.tenant.slug}</p>
                  <p className="mt-2 text-sm font-medium text-[#A78BFA]">
                    {data.trust_score >= 80 ? "Ready for a security review" : data.trust_score >= 50 ? "Partially ready — fix the top actions" : "Not ready — run a scan and answer a questionnaire first"}
                  </p>
                </div>

                <div className="grid gap-2 md:grid-cols-3">
                  <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
                    <p className="mb-3 text-[11px] uppercase tracking-[0.2em] text-white/60">Latest scan</p>
                    <p className="mb-1 font-display text-3xl capitalize">{data.scan.status || "No scan yet"}</p>
                    <p className="text-xs text-white/60">
                      {data.scan.completed_at ? new Date(data.scan.completed_at).toLocaleString() : "No scans recorded"}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2 text-[11px] uppercase tracking-wider">
                      <span className="rounded-full border border-red-500/30 bg-red-500/15 px-2.5 py-1 text-red-400">
                        Critical {data.scan.finding_counts.critical}
                      </span>
                      <span className="rounded-full border border-orange-500/30 bg-orange-500/15 px-2.5 py-1 text-orange-400">
                        High {data.scan.finding_counts.high}
                      </span>
                      <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 text-amber-400">
                        Medium {data.scan.finding_counts.medium}
                      </span>
                      <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-white/60">
                        Low {data.scan.finding_counts.low}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
                    <p className="mb-3 text-[11px] uppercase tracking-[0.2em] text-white/60">Questionnaire</p>
                    <p className="font-display text-3xl">{data.questionnaire.answers}</p>
                    <p className="mt-1 text-xs text-white/60">template answers saved</p>
                  </div>

                  <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
                    <p className="mb-3 text-[11px] uppercase tracking-[0.2em] text-white/60">Compliance tasks</p>
                    <p className="font-display text-3xl">
                      {data.compliance.done}
                      <span className="text-lg text-white/60">/{data.compliance.total}</span>
                    </p>
                    <p className="mt-1 text-xs text-white/60">tasks marked done</p>
                  </div>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-white/60">
                  Generated {new Date(data.generated_at).toLocaleString()}. Counts only; no findings, endpoints, or PII are exposed. Scans are automated checks and do not constitute a penetration test or a complete security assessment.
                </p>

                <div className="mt-4">
                  <a
                    href={`${API}/api/trust/passport/${encodeURIComponent(slug)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block rounded-full bg-[#F5F3EF] px-6 py-3 text-sm font-medium text-[#0A0A0A] transition hover:bg-white"
                  >
                    Download Trust Passport (PDF)
                  </a>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
      <div className="border-t border-white/[0.08] bg-[#0A0A0A] px-5 py-4 text-center text-xs text-white/60">
        Powered by ShieldX — Get your own Trust Center at{" "}
        <a href="https://shieldex.dev/" className="text-[#A78BFA] hover:underline">
          shieldex.dev
        </a>
      </div>
      <Footer />
    </main>
  );
}


