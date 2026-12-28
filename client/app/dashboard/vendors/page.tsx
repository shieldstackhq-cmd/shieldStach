"use client";

import { apiBase, authFetch, getToken } from "../../../lib/auth-client";

import { useState, useEffect, useCallback } from "react";
import Badge from "../../../components/dashboard/Badge";

const API = apiBase();

export default function VendorsPage() {
  const [token] = useState(() => {
    try { return getToken() || ""; } catch { return ""; }
  });
  const [vendors, setVendors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [category, setCategory] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    if (!token) return;
    authFetch(`${API}/api/vendors`, { headers: {} })
      .then((r) => r.json())
      .then((d) => { setVendors(Array.isArray(d) ? d : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [token]);
  useEffect(() => { load(); }, [load]);

  const addVendor = async () => {
    if (!name || !domain) return;
    setSaving(true);
    try {
      const res = await authFetch(`${API}/api/vendors`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, domain, category }),
      });
      if (res.ok) {
        setShowModal(false);
        setName(""); setDomain(""); setCategory("");
        load();
      }
    } catch {}
    setSaving(false);
  };

  const summary = { total: vendors.length, high: vendors.filter((v) => v.risk_level === "high").length, dpA: vendors.length ? Math.round((vendors.filter((v) => v.risk_level !== "high").length / vendors.length) * 100) + "%" : "0%" };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA] mb-2">Security</p>
          <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.02em] text-[#FAFAFA] leading-[1.05] mb-2">Vendors</h1>
        </div>
        <button onClick={() => setShowModal(true)} className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-[12px] font-medium hover:bg-[#8B5CF6] transition-colors">
          Add Vendor
        </button>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-2">Total Subprocessors</p>
          <p className="font-mono text-3xl text-[#FAFAFA]">{summary.total}</p>
        </div>
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-2">High-Risk Vendors</p>
          <p className="font-mono text-3xl text-[#FAFAFA]">{summary.high}</p>
        </div>
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-2">DPA Signed %</p>
          <p className="font-mono text-3xl text-[#FAFAFA]">{summary.dpA}</p>
        </div>
      </div>

      {/* Vendor directory */}
      <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-3">Vendor Directory</p>
        {loading ? (
          <p className="text-[12px] text-[#A1A1AA]">Loading…</p>
        ) : vendors.length === 0 ? (
          <p className="text-[12px] text-[#A1A1AA]">No vendors yet. Click Add Vendor to create one.</p>
        ) : (
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-[#27272A] text-[#A1A1AA] text-[11px] uppercase tracking-widest">
                <th className="text-left py-2 px-3">Vendor Name</th>
                <th className="text-left py-2 px-3">Category</th>
                <th className="text-left py-2 px-3">Domain</th>
                <th className="text-left py-2 px-3">Risk Level</th>
                <th className="text-left py-2 px-3">DPA Status</th>
              </tr>
            </thead>
            <tbody>
              {vendors.map((v, i) => (
                <tr key={i} className="border-b border-[#27272A] last:border-0 hover:bg-[#18181F]">
                  <td className="py-2 px-3 text-[#FAFAFA]">{v.name}</td>
                  <td className="py-2 px-3 text-[#A1A1AA] text-[11px]">{v.category || "—"}</td>
                  <td className="py-2 px-3 text-[#A1A1AA] text-[11px]">{v.domain}</td>
                  <td className="py-2 px-3">
                    <Badge variant={v.risk_level === "high" ? "critical" : v.risk_level === "medium" ? "running" : "passed"}>
                      {String(v.risk_level || "unknown").toUpperCase()}
                    </Badge>
                  </td>
                  <td className="py-2 px-3">
                    <Badge variant="passed">—</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5 w-full max-w-md space-y-3">
            <p className="text-[13px] text-[#FAFAFA] font-medium">Add Vendor</p>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Vendor name" className="w-full px-3 py-1.5 rounded-lg bg-[#09090B] border border-[#27272A] text-[13px] text-[#FAFAFA] placeholder:text-[#A1A1AA] outline-none focus:border-[#7C3AED]" />
            <input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="domain.com" className="w-full px-3 py-1.5 rounded-lg bg-[#09090B] border border-[#27272A] text-[13px] text-[#FAFAFA] placeholder:text-[#A1A1AA] outline-none focus:border-[#7C3AED]" />
            <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category (optional)" className="w-full px-3 py-1.5 rounded-lg bg-[#09090B] border border-[#27272A] text-[13px] text-[#FAFAFA] placeholder:text-[#A1A1AA] outline-none focus:border-[#7C3AED]" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowModal(false)} className="px-3 py-1.5 rounded-lg bg-[#111115] text-[#A1A1AA] text-[12px] border border-[#27272A]">Cancel</button>
              <button onClick={addVendor} disabled={saving || !name || !domain} className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-[12px] font-medium hover:bg-[#8B5CF6] disabled:opacity-60">
                {saving ? "Adding…" : "Add"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
