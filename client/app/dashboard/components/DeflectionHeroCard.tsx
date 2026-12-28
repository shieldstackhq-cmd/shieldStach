"use client";

import { apiBase, authFetch, getToken } from "../../../lib/auth-client";

import { useState, useEffect } from "react";

const API = apiBase();

export default function DeflectionHeroCard() {
  const [token, setToken] = useState("");
  const [total, setTotal] = useState(0);
  const [shareLinkViews, setShareLinkViews] = useState(0);
  const [trustCenterViews, setTrustCenterViews] = useState(0);
  const [tenantSlug, setTenantSlug] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const t = getToken();
    if (t) setToken(t);
  }, []);

  useEffect(() => {
    if (!token) return;
    authFetch(`${API}/api/trust/deflects?days=30`, {
      headers: {},
    })
      .then((r) => r.json())
      .then((d: any) => {
        setShareLinkViews(d.share_link_views || 0);
        setTrustCenterViews(d.trust_center_views || 0);
        setTotal(d.total || d.trust_center_views + d.share_link_views || 0);
      })
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    if (!token) return;
    authFetch(`${API}/api/tenants/me`, {
      headers: {},
    })
      .then((r) => r.json())
      .then((d: any) => {
        setTenantSlug(d.slug || "");
      })
      .catch(() => {});
  }, [token]);

  const copyLink = () => {
    const link = `${window.location.origin}/trust?tenant=${tenantSlug}`;
    navigator.clipboard.writeText(link).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="rounded-[30px] bg-[#0D0D12] p-6 text-white sm:p-8">
      <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-[#A78BFA]">
        Questionnaires deflected
      </p>
      <div className="flex items-end gap-4 mb-2">
        <span className="font-display text-6xl tabular-nums text-[#F5F3EF]">{total}</span>
        <span className="text-sm text-white/60 mb-2">this month</span>
      </div>
      {total === 0 ? (
        <p className="text-sm text-white/60 mb-4">
          Share your Trust Center with a buyer to start deflecting questionnaires.
        </p>
      ) : (
        <p className="text-sm text-white/60 mb-4">
          Your Trust Center has been viewed {total} times by buyers. Each view is a questionnaire you did not have to answer.
        </p>
      )}
      <div className="flex gap-3">
        <button
          onClick={copyLink}
          className="rounded-full bg-[#A78BFA] px-6 py-2 text-sm font-medium text-[#0A0A0A] transition hover:bg-[#C4B5FD]"
        >
          {copied ? "Copied!" : "Copy Trust Center link"}
        </button>
        <a
          href="/dashboard/trust"
          className="rounded-full border border-white/10 px-6 py-2 text-sm text-white/60 transition hover:text-white/90"
        >
          See who viewed it
        </a>
      </div>
    </div>
  );
}