"use client";

import { apiBase, authFetch, getToken } from "../../../lib/auth-client";
import Badge from "../../../components/dashboard/Badge";
import { useCallback, useEffect, useState } from "react";

const API_BASE = apiBase();

interface ShareLink {
  id: string;
  label: string | null;
  expires_at: string;
  revoked_at: string | null;
  created_at: string;
  view_count?: number | null;
}

interface CreatedLink {
  id: string;
  url: string;
  expires_at: string;
}

function statusFor(link: ShareLink): "Active" | "Expired" | "Revoked" {
  if (link.revoked_at) return "Revoked";
  if (link.expires_at && new Date(link.expires_at).getTime() < Date.now()) return "Expired";
  return "Active";
}

function formatDate(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export default function ShareLinksPage() {
  const [links, setLinks] = useState<ShareLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [expiresDays, setExpiresDays] = useState("7");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [created, setCreated] = useState<(CreatedLink & { label: string }) | null>(null);
  const [copied, setCopied] = useState(false);
  const [createdUrls, setCreatedUrls] = useState<Record<string, string>>({});

  const loadLinks = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setError("Session expired");
      setLoading(false);
      return;
    }
    try {
      const res = await authFetch(`${API_BASE}/api/share-links`, { headers: {} });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "Failed to load share links");
        return;
      }
      const list = Array.isArray(data) ? data : Array.isArray(data?.share_links) ? data.share_links : [];
      setLinks(list);
      setError(null);
    } catch {
      setError("Failed to load share links");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLinks();
  }, [loadLinks]);

  const openCreate = () => {
    setLabel("");
    setExpiresDays("7");
    setCreateError(null);
    setCreated(null);
    setCopied(false);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setCreated(null);
    setCreateError(null);
    setCopied(false);
  };

  const createLink = async () => {
    if (!label.trim()) {
      setCreateError("Label is required");
      return;
    }
    setCreating(true);
    setCreateError(null);
    setCopied(false);
    try {
      const res = await authFetch(`${API_BASE}/api/share-links`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: label.trim(), expires_days: Number(expiresDays) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.id) {
        setCreateError(data?.error || data?.detail || `Failed to create link (HTTP ${res.status})`);
        return;
      }
      const link = data as CreatedLink;
      setCreated({ ...link, label: label.trim() });
      setCreatedUrls((prev) => ({ ...prev, [link.id]: link.url }));
      await loadLinks();
    } catch {
      setCreateError("Failed to create link");
    } finally {
      setCreating(false);
    }
  };

  const copyCreatedUrl = async () => {
    if (!created?.url) return;
    try {
      await navigator.clipboard.writeText(created.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCreateError("Copy failed — select and copy the URL manually.");
    }
  };

  const revokeLink = async (id: string) => {
    try {
      const res = await authFetch(`${API_BASE}/api/share-links/${id}`, { method: "DELETE", headers: {} });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "Failed to revoke link");
        return;
      }
      setLinks((prev) => prev.map((l) => (l.id === id ? { ...l, revoked_at: new Date().toISOString() } : l)));
    } catch {
      setError("Failed to revoke link");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA] mb-2">Collaboration</p>
          <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.02em] text-[#FAFAFA] leading-[1.05] mb-2">Share Links</h1>
        </div>
        <button
          onClick={openCreate}
          className="px-4 py-2 rounded-lg bg-[#7C3AED] text-white text-sm font-medium hover:bg-[#8B5CF6] transition-colors"
        >
          + Create Buyer Link
        </button>
      </div>

      {loading && (
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5 text-[13px] text-[#A1A1AA]">Loading share links…</div>
      )}

      {!loading && error && (
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5 text-[13px] text-[#F87171]">
          {error}
        </div>
      )}

      {!loading && !error && links.length === 0 && (
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-6 text-center space-y-3">
          <p className="text-[13px] text-[#FAFAFA]">
            No share links yet. Create a buyer link to send an NDA-gated or public view of your Trust Center.
          </p>
          <button
            onClick={openCreate}
            className="px-4 py-2 rounded-lg bg-[#7C3AED] text-white text-sm font-medium hover:bg-[#8B5CF6] transition-colors"
          >
            + Create Buyer Link
          </button>
        </div>
      )}

      {!loading && !error && links.length > 0 && (
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5 overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-[#27272A] text-[#A1A1AA] text-[11px] uppercase tracking-widest">
                <th className="text-left py-2 px-3">Label</th>
                <th className="text-left py-2 px-3">Expiration Date</th>
                <th className="text-left py-2 px-3">Views</th>
                <th className="text-left py-2 px-3">Status</th>
                <th className="text-left py-2 px-3"></th>
              </tr>
            </thead>
            <tbody>
              {links.map((link) => {
                const status = statusFor(link);
                const url = createdUrls[link.id];
                return (
                  <tr key={link.id} className="border-b border-[#27272A] last:border-0 hover:bg-[#18181F]">
                    <td className="py-2 px-3 text-[#FAFAFA]">{link.label || "Untitled"}</td>
                    <td className="py-2 px-3 font-mono text-[#A1A1AA] text-[11px]">{formatDate(link.expires_at)}</td>
                    <td className="py-2 px-3 font-mono text-[#FAFAFA]">{link.view_count ?? "—"}</td>
                    <td className="py-2 px-3">
                      <Badge variant={status === "Active" ? "passed" : "expired"}>{status.toUpperCase()}</Badge>
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex flex-wrap items-center gap-3">
                        {url ? (
                          <button
                            onClick={() => { navigator.clipboard.writeText(url).catch(() => {}); }}
                            className="text-[11px] text-[#A78BFA] hover:underline"
                          >
                            Copy
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#A1A1AA]" title="The plaintext token is shown only at creation.">
                            Reveal not possible — create a new link to get the URL
                          </span>
                        )}
                        {status !== "Revoked" && (
                          <button
                            onClick={() => revokeLink(link.id)}
                            className="text-[11px] text-[#F87171] hover:underline"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Create buyer link">
          <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#111115] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-medium text-[#FAFAFA]">Create Buyer Link</h3>
              <button onClick={closeModal} className="text-[12px] text-[#A1A1AA] hover:text-white">Close</button>
            </div>

            {created ? (
              <>
                <p className="text-[13px] text-[#FAFAFA]">Link for {created.label}</p>
                <p className="text-[12px] text-[#FBBF24]">Copy this link now. It will not be shown again.</p>
                <div className="flex gap-2">
                  <input
                    readOnly
                    value={created.url}
                    aria-label="Created share link URL"
                    className="flex-1 min-w-0 rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-[11px] text-[#FAFAFA]"
                  />
                  <button
                    onClick={copyCreatedUrl}
                    className="px-3 py-2 rounded-lg bg-[#7C3AED] text-white text-[12px] font-medium hover:bg-[#8B5CF6]"
                  >
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <div className="flex justify-end">
                  <button onClick={closeModal} className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-[12px] font-medium hover:bg-[#8B5CF6]">
                    Done
                  </button>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="share-label" className="text-[11px] text-[#A1A1AA] mb-1 block">Label</label>
                  <input
                    id="share-label"
                    name="label"
                    value={label}
                    onChange={(e) => { setLabel(e.target.value); if (createError) setCreateError(null); }}
                    placeholder="Test buyer"
                    className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-[#27272A] text-[12px] text-[#FAFAFA] placeholder:text-[#A1A1AA] outline-none focus:border-[#7C3AED]"
                  />
                </div>
                <div>
                  <label htmlFor="share-expiry" className="text-[11px] text-[#A1A1AA] mb-1 block">Expiry</label>
                  <select
                    id="share-expiry"
                    name="expires_days"
                    value={expiresDays}
                    onChange={(e) => setExpiresDays(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#09090B] border border-[#27272A] text-[12px] text-[#FAFAFA] outline-none focus:border-[#7C3AED]"
                  >
                    <option value="1">1 day</option>
                    <option value="7">7 days</option>
                    <option value="30">30 days</option>
                  </select>
                </div>
                {createError && <p className="text-[11px] text-[#F87171]">{createError}</p>}
                <div className="flex justify-end gap-2">
                  <button onClick={closeModal} className="px-3 py-1.5 rounded-lg border border-[#27272A] text-[#A1A1AA] text-[12px]">Cancel</button>
                  <button
                    onClick={createLink}
                    disabled={creating}
                    className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-[12px] font-medium hover:bg-[#8B5CF6] disabled:opacity-60"
                  >
                    {creating ? "Creating…" : "Create link"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
