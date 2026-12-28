"use client";

import { useState, useEffect } from "react";
import { api } from "../../../api";
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8787";

interface ShareLink {
  id: string;
  label: string | null;
  expires_at: string;
  revoked_at: string | null;
  created_at: string;
  view_count: number;
}

interface CreatedLink {
  id: string;
  url: string;
  expires_at: string;
}

export const ShareLinksCard = () => {
  const [links, setLinks] = useState<ShareLink[]>([]);
  const [creating, setCreating] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newExpires, setNewExpires] = useState("7");
  const [justCreated, setJustCreated] = useState<CreatedLink | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.get<ShareLink[]>("/api/share-links").then(setLinks).catch(() => {});
  }, []);

  const createLink = async () => {
    if (!newLabel.trim()) return;
    setCreating(true);
    try {
      const res = await api.post<CreatedLink, any>("/api/share-links", {
        label: newLabel.trim(),
        expires_days: Number(newExpires),
      });
      setJustCreated(res);
      setLinks((prev) => [
        { id: res.id, label: newLabel.trim(), expires_at: res.expires_at, revoked_at: null, created_at: new Date().toISOString(), view_count: 0 },
        ...prev,
      ]);
      setNewLabel("");
      setNewExpires("7");
    } catch (e) {
      console.error(e);
    } finally {
      setCreating(false);
    }
  };

  const revoke = async (id: string) => {
    try {
      const token = localStorage.getItem("token");
      await fetch(`${API_BASE}/api/share-links/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      setLinks((prev) => prev.filter((l) => l.id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  const copyUrl = () => {
    if (!justCreated) return;
    navigator.clipboard.writeText(justCreated.url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="space-y-4 rounded-[22px] border border-white/10 bg-[#14141A] p-6">
      <h2 className="text-sm uppercase tracking-[0.1em] text-white/60">Share Links</h2>

      {justCreated && (
        <div className="rounded-[16px] border border-amber-500/30 bg-amber-500/10 p-4">
          <p className="text-sm text-amber-200 mb-2">Copy this link now. It will not be shown again.</p>
          <div className="flex gap-2">
            <input
              readOnly
              value={justCreated.url}
              className="flex-1 rounded-full border border-white/10 bg-[#0A0A0A] px-4 py-2 text-xs text-white"
            />
            <button
              onClick={copyUrl}
              className="rounded-full bg-[#F5F3EF] px-4 py-2 text-xs font-medium text-[#0A0A0A]"
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      )}

      <div className="flex gap-3">
        <input
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="Label"
          className="flex-1 rounded-full border border-white/10 bg-[#0A0A0A] px-4 py-2 text-sm text-white placeholder-white/30 focus:border-[#A78BFA] focus:outline-none"
        />
        <select
          value={newExpires}
          onChange={(e) => setNewExpires(e.target.value)}
          className="rounded-full border border-white/10 bg-[#0A0A0A] px-4 py-2 text-sm text-white"
        >
          <option value="1">1 day</option>
          <option value="7">7 days</option>
          <option value="30">30 days</option>
        </select>
        <button
          onClick={createLink}
          disabled={creating}
          className="rounded-full bg-[#F5F3EF] px-6 py-3 text-sm font-medium text-[#0A0A0A] transition hover:bg-white"
        >
          {creating ? "Creating…" : "Create share link"}
        </button>
      </div>

      {links.length === 0 && (
        <p className="text-sm text-white/60">No share links yet.</p>
      )}

      {links.map((link) => (
        <div key={link.id} className="rounded-[22px] border border-white/10 bg-[#0A0A0A] p-5 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-white/80">{link.label || "Untitled"}</p>
            <p className="text-xs text-white/60">Expires: {new Date(link.expires_at).toLocaleDateString()}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-white/60">Views: {link.view_count ?? 0}</p>
            <button
              onClick={() => revoke(link.id)}
              className="text-sm text-[#64748B] hover:underline"
            >
              Revoke
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};
