"use client";

import { apiBase } from "../../../lib/auth-client";

import { useEffect, useState } from "react";
import { Nav } from "../../../components/Nav";
import { Footer } from "../../../components/Footer";
import Link from "next/link";

const API = apiBase();

export default function TrustDirectoryPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filteredItems, setFilteredItems] = useState<any[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      setItems([]);
      try {
        const res = await fetch(`${API}/api/trust/public/directory?limit=50`);
        if (!res.ok) {
          if (!cancelled) setError("Trust Directory not available.");
        } else {
          const json = await res.json();
          if (!cancelled) setItems(json.items || []);
        }
      } catch {
        if (!cancelled) setError("Network error while loading Trust Directory.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      setFilteredItems(items);
    } else {
      setFilteredItems(
        items.filter(
          (it) =>
            String(it.name || "").toLowerCase().includes(q) ||
            String(it.slug || "").toLowerCase().includes(q)
        )
      );
    }
  }, [search, items]);

  const total = items.length;

  return (
    <main className="min-h-screen w-full bg-[#0A0A0A]">
      <div className="grid gap-2 p-2">
        <section className="rounded-[30px] bg-[#0D0D12] px-5 pb-10 pt-3 text-white sm:px-8 sm:pb-14">
          <Nav />

          <div className="pt-8">
            <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-[#A78BFA]">Trust Network</p>
            <h1 className="mb-4 font-display text-[clamp(2.2rem,4.2vw,3.6rem)] leading-[1.02] tracking-[-0.02em]">
              Trust Network
            </h1>

            <p className="mb-8 text-sm text-white/60">
              Trust Network — {total} companies publish their Trust Center on ShieldX.
            </p>

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or slug…"
              aria-label="Search tenants"
              className="mb-6 w-full max-w-[400px] rounded-full border border-white/10 bg-[#0A0A0A] px-4 py-3 text-sm text-white placeholder-white/30 focus:border-[#A78BFA] focus:outline-none"
            />

            {loading && <p className="text-sm text-[#A78BFA]">Loading…</p>}
            {error && (
              <p className="max-w-[60ch] rounded-[22px] border border-white/10 bg-[#14141A] p-5 text-sm leading-relaxed text-white/70">{error}</p>
            )}
            {!loading && filteredItems.length === 0 && (
              <p className="mt-8 text-white/60">No tenants have opted into public trust yet.</p>
            )}
            {!loading && filteredItems.length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#0D0D12]">
                <table className="w-full text-sm text-left text-white/80">
                  <thead>
                    <tr className="border-b border-white/[0.08]">
                      <th className="px-4 py-3 text-[11px] uppercase tracking-wider text-white/60">Tenant</th>
                      <th className="px-4 py-3 text-[11px] uppercase tracking-wider text-white/60">Trust Score</th>
                      <th className="px-4 py-3 text-[11px] uppercase tracking-wider text-white/60">Readiness</th>
                      <th className="px-4 py-3 text-[11px] uppercase tracking-wider text-white/60">Last Verified</th>
                      <th className="px-4 py-3 text-[11px] uppercase tracking-wider text-white/60">Vendors</th>
                      <th className="px-4 py-3 text-[11px] uppercase tracking-wider text-white/60">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.08]">
                    {filteredItems.map((it) => (
                      <tr key={it.slug}>
                        <td className="px-4 py-3">
                          <p className="font-medium">{it.name}</p>
                          <p className="text-xs text-white/60 font-mono">{it.slug}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-display text-xl" style={{ color: "#A78BFA" }}>
                            {it.score}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-white/60">
                          {it.score >= 80 ? "Ready for a security review" : it.score >= 50 ? "Partially ready" : "Not ready"}
                        </td>
                        <td className="px-4 py-3 text-xs text-white/60 font-mono">
                          {it.last_verified ? new Date(it.last_verified).toLocaleDateString() : "—"}
                        </td>
                        <td className="px-4 py-3">
                          {it.vendor_links && it.vendor_links.length > 0 ? (
                            <div className="flex flex-col gap-1">
                              {it.vendor_links.map((vl: any, idx: number) => (
                                <Link
                                  key={idx}
                                  href={`/trust/${vl.slug}`}
                                  className="text-xs text-[#A78BFA] hover:underline"
                                >
                                  Vendor: {vl.name} ↗
                                </Link>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-white/60">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            href={`/trust/${it.slug}`}
                            className="text-sm text-[#A78BFA] hover:underline"
                          >
                            View Trust Center
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-6 text-xs text-white/60">
              Score is computed from scans, questionnaire answers, and compliance tasks.
            </p>
            <div className="mt-8 rounded-[22px] border border-white/10 bg-[#14141A] p-6 text-center">
              <p className="text-sm text-white/60 mb-3">Is your company listed?</p>
              <Link href="/signup" className="rounded-full bg-[#A78BFA] px-6 py-3 text-sm font-medium text-[#0A0A0A] transition hover:bg-[#C4B5FD]">
                Claim your Trust Center →
              </Link>
            </div>
          </div>
        </section>
      </div>
      <Footer />
      <div className="border-t border-white/[0.08] bg-[#0A0A0A] px-5 py-4 text-center text-xs text-white/60">
        Powered by ShieldX — Get your own Trust Center at{" "}
        <Link href="https://shieldex.dev/" className="text-[#A78BFA] hover:underline">
          shieldex.dev
        </Link>
      </div>
    </main>
  );
}