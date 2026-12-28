"use client";

import { apiBase, authFetch } from "../../lib/auth-client";

import { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSuperadmin } from "../../lib/useSuperadmin";
import Link from "next/link";
import { Search, Share2, HelpCircle, Play } from "lucide-react";

const API = apiBase();

const pageNames: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/scans": "Scans",
  "/dashboard/schedules": "Schedules",
  "/dashboard/questionnaire": "Questionnaire",
  "/dashboard/compliance": "Compliance",
  "/dashboard/trust": "Trust Center",
  "/dashboard/vendors": "Vendors",
  "/dashboard/ai": "AI Inventory",
  "/dashboard/share-links": "Share Links",
  "/dashboard/team": "Team",
  "/dashboard/billing": "Billing",
  "/dashboard/security": "Security",
  "/dashboard/settings": "Settings",
};

export default function Topbar({ token, onLogout }: { token: string; onLogout: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [scanError, setScanError] = useState("");
  const [tenantName, setTenantName] = useState("");
  const [plan, setPlan] = useState("");
  const [pageName, setPageName] = useState("Overview");
  const [opacity, setOpacity] = useState(1);
  const [publicTrust, setPublicTrust] = useState(false);
  const [tenantSlug, setTenantSlug] = useState("");
  const { isSuperadmin } = useSuperadmin();

  useEffect(() => {
    if (!token) return;
    authFetch(`${API}/api/tenants/me`, { headers: {} })
      .then((r) => r.json())
      .then((d) => {
        setTenantName(d?.name || d?.slug || "My Workspace");
        setPlan(d?.plan || "free");
        setPublicTrust(d?.public_trust === true);
        setTenantSlug(d?.slug || "");
      })
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    const newName = pageNames[pathname] || "Dashboard";
    setOpacity(0);
    const timer = setTimeout(() => {
      setPageName(newName);
      setOpacity(1);
    }, 150);
    return () => clearTimeout(timer);
  }, [pathname]);

  const toggleTrustCenter = async () => {
    const next = !publicTrust;
    try {
      await authFetch(`${API}/api/tenants/me`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ public_trust: next }),
      });
      setPublicTrust(next);
    } catch {}
  };

  const runScan = async () => {
    const url = search.trim();
    if (!url) {
      setScanError("Enter a URL to scan");
      return;
    }
    setScanError("");
    try {
      const res = await authFetch(`${API}/api/scans`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target_url: url }),
      });
      const d = await res.json();
      const scanId = d?.id || d?.scan_id;
      if (scanId) {
        router.push(`/dashboard/scans/detail?id=${encodeURIComponent(scanId)}`);
      } else {
        router.push(`/dashboard/scans?target=${encodeURIComponent(url)}`);
      }
    } catch {
      router.push(`/dashboard/scans?target=${encodeURIComponent(url)}`);
    }
  };

  return (
    <header className="flex items-center justify-between h-16 px-6 bg-[#09090B] border-b border-[#27272A]">
      {/* Left: breadcrumb */}
      <div className="flex items-center gap-2 min-w-0">
        <span className="text-[13px] text-[#A1A1AA]">Dashboard</span>
        <span className="text-[13px] text-[#A1A1AA]">/</span>
        <span className="text-[13px] text-[#FAFAFA] transition-opacity duration-150" style={{ opacity }}>
          {pageName}
        </span>
      </div>

      {/* Center: monospace quick-scan input */}
      <div className="flex-1 max-w-xl mx-6">
        <div className="flex items-center gap-2 bg-[#111115] border border-[#27272A] rounded-lg px-3 py-1.5 focus-within:border-[#7C3AED] transition-colors">
          <span className="font-mono text-[12px] text-[#A1A1AA]">$</span>
          <input
            type="text"
            name="shieldstack-scan-target"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={search}
            onChange={(e) => { setSearch(e.target.value); if (scanError) setScanError(""); }}
            onKeyDown={(e) => { if (e.key === "Enter") runScan(); }}
            placeholder="shieldstack scan https://..."
            className="flex-1 bg-transparent font-mono text-[12px] text-[#FAFAFA] placeholder:text-[#A1A1AA] outline-none"
          />
          <button
            onClick={runScan}
            className="flex items-center gap-1 px-3 py-1 rounded-md bg-[#7C3AED] text-white text-[11px] font-medium hover:bg-[#8B5CF6] transition-colors"
          >
            <Play size={11} />
            Run Scan
          </button>
        </div>
        {scanError && <p className="mt-1 text-[10px] text-[#F87171]">{scanError}</p>}
      </div>

      {/* Right */}
      <div className="flex items-center gap-3">
        <button
          onClick={toggleTrustCenter}
          className={`text-[11px] px-3 py-1.5 rounded-lg border transition-colors ${
            publicTrust
              ? "bg-[rgba(16,185,129,0.12)] text-[#10B981] border-[rgba(16,185,129,0.3)]"
              : "bg-[#111115] text-[#A1A1AA] border-[#27272A]"
          }`}
        >
          {publicTrust ? "Trust Center: Live" : "Trust Center: Not public"}
        </button>
        {tenantSlug && (
          <button
            onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/trust?tenant=${tenantSlug}`); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-[11px] font-medium hover:bg-[#8B5CF6] transition-colors"
          >
            <Share2 size={12} />
            Share Trust Center
          </button>
        )}
        <button className="text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors" aria-label="Help">
          <HelpCircle size={18} />
        </button>
        <div className="w-8 h-8 rounded bg-[#7C3AED]/15 flex items-center justify-center text-[12px] text-[#A78BFA] font-medium">
          U
        </div>
        <button onClick={onLogout} className="text-[12px] text-[#A1A1AA] hover:text-[#FAFAFA] transition-colors">
          Log out
        </button>
        {isSuperadmin && (
          <Link href="/admin" className="text-[12px] text-[#A78BFA] hover:text-[#8B5CF6] transition-colors">
            Admin →
          </Link>
        )}
      </div>
    </header>
  );
}
