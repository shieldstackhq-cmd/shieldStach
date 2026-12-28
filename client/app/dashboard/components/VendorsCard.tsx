"use client";

import { useState, useEffect } from "react";
import { api } from "../../../api";

interface Vendor {
  id: string;
  name: string;
  domain: string;
  category?: string;
  risk_level: "low" | "medium" | "high" | "unknown";
  findings_summary?: any;
  sub_processors?: string[];
  certifications?: string[];
}

export const VendorsCard = () => {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [subProcs, setSubProcs] = useState("");
  const [certs, setCerts] = useState("");
  const [fetchResult, setFetchResult] = useState<any>(null);
  const [fetchVendorId, setFetchVendorId] = useState<string | null>(null);

  useEffect(() => {
    api.get<Vendor[]>("/api/vendors").then(setVendors).catch(() => {});
  }, []);

  const addVendor = async () => {
    if (!name || !domain) return;
    setLoading(true);
    try {
      const v = await api.post<Vendor, any>("/api/vendors", { name, domain, category });
      setVendors((prev) => [v, ...prev]);
      setName("");
      setDomain("");
      setCategory("");
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const recheck = async (id: string) => {
    setLoading(true);
    try {
      const vendor = vendors.find((v) => v.id === id);
      if (!vendor) return;
      const updated = await api.post<Vendor, any>("/api/vendors", {
        name: vendor.name,
        domain: vendor.domain,
        category: vendor.category,
      });
      setVendors((prev) => prev.map((v) => (v.id === id ? updated : v)));
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const fetchTrust = async (id: string) => {
    setLoading(true);
    try {
      const res = await api.post<any, any>(`/api/vendors/${id}/fetch-trust`, {});
      setFetchResult(res);
      setFetchVendorId(id);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const applyFetch = async () => {
    if (!fetchVendorId || !fetchResult?.found) return;
    try {
      const updated = await api.patch<Vendor, any>(`/api/vendors/${fetchVendorId}`, {
        sub_processors: fetchResult.found.sub_processors,
        certifications: fetchResult.found.certifications,
      });
      setVendors((prev) => prev.map((v) => (v.id === fetchVendorId ? updated : v)));
      setFetchResult(null);
      setFetchVendorId(null);
    } catch (e) {
      console.error(e);
    }
  };

  const saveExtra = async (id: string) => {
    try {
      const updated = await api.patch<Vendor, any>(`/api/vendors/${id}`, {
        sub_processors: subProcs.split(",").map((s) => s.trim()).filter(Boolean),
        certifications: certs.split(",").map((s) => s.trim()).filter(Boolean),
      });
      setVendors((prev) => prev.map((v) => (v.id === id ? updated : v)));
      setEditingId(null);
    } catch (e) {
      console.error(e);
    }
  };

  const riskColor = (level: string) => {
    switch (level) {
      case "high": return "bg-red-500/15 text-red-400 border border-red-500/30";
      case "medium": return "bg-amber-500/15 text-amber-400 border border-amber-500/30";
      case "low": return "bg-green-500/15 text-green-400 border border-green-500/30";
      default: return "bg-gray-500/15 text-gray-400 border border-gray-500/30";
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0D0D12] p-6">
      <h3 className="text-lg font-medium mb-4 text-white">Vendor Risk</h3>
      <p className="text-white/60 text-xs mb-4">
        Runs unauthenticated OWASP checks against the vendor's public website only. Does not assess internal security, certifications, or sub-processors.
      </p>
      <div className="flex gap-2 mb-4">
        <input
          className="flex-1 rounded-lg border border-white/10 bg-[#0A0A0A] px-3 py-2 text-sm text-white placeholder-white/30"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="flex-1 rounded-lg border border-white/10 bg-[#0A0A0A] px-3 py-2 text-sm text-white placeholder-white/30"
          placeholder="Domain (e.g. example.com)"
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
        />
        <input
          className="flex-1 rounded-lg border border-white/10 bg-[#0A0A0A] px-3 py-2 text-sm text-white placeholder-white/30"
          placeholder="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />
        <button
          onClick={addVendor}
          disabled={loading}
          className="rounded-full bg-[#F5F3EF] px-4 py-2 text-sm font-medium text-[#0A0A0A] disabled:opacity-50"
        >
          Add
        </button>
      </div>
      <div className="space-y-2">
        {vendors.map((v) => (
          <div key={v.id} className="rounded-lg bg-[#0A0A0A] border border-white/10 p-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-white font-medium">{v.name}</div>
                <div className="text-xs text-white/60">{v.domain} {v.category && `· ${v.category}`}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${riskColor(v.risk_level)}`}>
                  {v.risk_level}
                </span>
                <button
                  onClick={() => recheck(v.id)}
                  disabled={loading}
                  className="text-xs text-[#A78BFA] hover:text-white"
                >
                  Re-check
                </button>
                <button
                  onClick={() => fetchTrust(v.id)}
                  disabled={loading}
                  className="text-xs text-[#A78BFA] hover:text-white"
                >
                  Refresh from trust center
                </button>
                <button
                  onClick={() => {
                    setEditingId(v.id);
                    setSubProcs((v.sub_processors || []).join(", "));
                    setCerts((v.certifications || []).join(", "));
                  }}
                  className="text-xs text-[#A78BFA] hover:text-white"
                >
                  Edit
                </button>
              </div>
            </div>
            {(v.sub_processors?.length || v.certifications?.length) ? (
              <div className="mt-2 text-xs text-white/60">
                {v.sub_processors?.length ? <div>Sub-processors: {v.sub_processors.join(", ")}</div> : null}
                {v.certifications?.length ? <div>Certifications: {v.certifications.join(", ")}</div> : null}
              </div>
            ) : null}
            {fetchVendorId === v.id && fetchResult && (
              <div className="mt-2 rounded-lg border border-white/10 bg-[#0A0A0A] p-3 text-xs text-white/70">
                <p className="mb-2 font-medium text-white">Parsed from trust center</p>
                <p>Sources: {(fetchResult.sources || []).join(", ") || "none"}</p>
                <p className="mt-1">Sub-processors: {(fetchResult.found?.sub_processors || []).join(", ") || "none"}</p>
                <p>Certifications: {(fetchResult.found?.certifications || []).join(", ") || "none"}</p>
                <p className="mt-1 text-white/60">Current sub-processors: {(v.sub_processors || []).join(", ") || "none"}</p>
                <p className="text-white/60">Current certifications: {(v.certifications || []).join(", ") || "none"}</p>
                <button
                  onClick={applyFetch}
                  className="mt-2 rounded-full bg-[#F5F3EF] px-4 py-2 text-sm font-medium text-[#0A0A0A]"
                >
                  Apply
                </button>
              </div>
            )}
            {editingId === v.id && (
              <div className="mt-2 space-y-2">
                <input
                  className="w-full rounded-lg border border-white/10 bg-[#0A0A0A] px-3 py-2 text-sm text-white placeholder-white/30"
                  placeholder="Sub-processors (comma separated)"
                  value={subProcs}
                  onChange={(e) => setSubProcs(e.target.value)}
                />
                <input
                  className="w-full rounded-lg border border-white/10 bg-[#0A0A0A] px-3 py-2 text-sm text-white placeholder-white/30"
                  placeholder="Certifications (comma separated)"
                  value={certs}
                  onChange={(e) => setCerts(e.target.value)}
                />
                <button
                  onClick={() => saveExtra(v.id)}
                  className="rounded-full bg-[#F5F3EF] px-4 py-2 text-sm font-medium text-[#0A0A0A]"
                >
                  Save
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};