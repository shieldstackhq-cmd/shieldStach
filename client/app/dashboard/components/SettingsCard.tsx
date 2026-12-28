"use client";

import { useEffect, useState } from "react";

import { apiBase, getToken, authFetch } from "../../../lib/auth-client";
const API = apiBase();

export const SettingsCard = () => {
  const [slug, setSlug] = useState<string | null>(null);
  const [publicTrust, setPublicTrust] = useState(false);
  const [guidedMode, setGuidedMode] = useState(false);
  const [deflects, setDeflects] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      const token = getToken();
      if (!token) return;
      try {
        const res = await authFetch(`${API}/api/tenants/me`, {
          headers: {},
        });
        if (!res.ok) throw new Error("Settings not available");
        const data = await res.json();
        setSlug(data.slug || null);
        setPublicTrust(data.public_trust === true);
        setGuidedMode(data.guided_mode === true);
        // Fetch deflect counter
        try {
          const deflectRes = await authFetch(`${API}/api/trust/deflects?days=30`, {
            headers: {},
          });
          if (deflectRes.ok) {
            const deflectData = await deflectRes.json();
            setDeflects(deflectData.total || 0);
          }
        } catch {
          // ignore
        }
      } catch {
        setError("Trust settings not available");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const togglePublicTrust = async () => {
    const token = getToken();
    if (!token || saving) return;
    const next = !publicTrust;
    setSaving(true);
    setError(null);
    try {
      const res = await authFetch(`${API}/api/tenants/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ public_trust: next }),
      });
      if (!res.ok) throw new Error("Failed to update setting");
      const data = await res.json();
      setPublicTrust(data.public_trust === true);
      setSlug(data.slug || slug);
    } catch {
      setError("Failed to update trust center setting");
    } finally {
      setSaving(false);
    }
  };

  const toggleGuidedMode = async () => {
    const token = getToken();
    if (!token || saving) return;
    const next = !guidedMode;
    setSaving(true);
    setError(null);
    try {
      const res = await authFetch(`${API}/api/tenants/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ guided_mode: next }),
      });
      if (!res.ok) throw new Error("Failed to update setting");
      const data = await res.json();
      setGuidedMode(data.guided_mode === true);
    } catch {
      setError("Failed to update guided mode setting");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
      <h3 className="mb-4 text-lg font-medium text-white">Trust Center Settings</h3>
      {loading && <p className="text-sm text-[#A78BFA]">Loading settings…</p>}
      {error && <p className="mb-3 text-sm text-[#64748B]">{error}</p>}
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-white/80">Public Trust Center</p>
          <p className="mt-1 text-xs leading-relaxed text-white/60">
            When enabled, anyone with your link can see your latest scan status, questionnaire answer count, and compliance task progress. Only counts, severity totals, and timestamps are shown. No endpoints, findings, or PII.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={publicTrust}
          onClick={togglePublicTrust}
          disabled={saving}
          className={`relative h-6 w-11 shrink-0 rounded-full border transition ${
            publicTrust ? "border-[#A78BFA] bg-[#6B21FF]" : "border-white/15 bg-white/10"
          } ${saving ? "opacity-60" : ""}`}
        >
          <span
            className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition ${
              publicTrust ? "left-[22px]" : "left-0.5"
            }`}
          />
        </button>
      </div>

      <div className="mt-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-white/80">Guided mode — show one action at a time</p>
          <p className="mt-1 text-xs leading-relaxed text-white/60">
            When enabled, the dashboard shows only the top action, your Trust Score, and a button to show the full dashboard.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={guidedMode}
          onClick={toggleGuidedMode}
          disabled={saving}
          className={`relative h-6 w-11 shrink-0 rounded-full border transition ${
            guidedMode ? "border-[#A78BFA] bg-[#6B21FF]" : "border-white/15 bg-white/10"
          } ${saving ? "opacity-60" : ""}`}
        >
          <span
            className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition ${
              guidedMode ? "left-[22px]" : "left-0.5"
            }`}
          />
        </button>
      </div>

      {publicTrust && slug && (
        <div className="mt-4 space-y-2">
          <p className="text-xs text-white/55">
            Public link:{" "}
            <a
              href={`/trust?tenant=${encodeURIComponent(slug)}`}
              className="text-[#A78BFA] underline underline-offset-4"
            >
              /trust?tenant={slug}
            </a>
          </p>
          <p className="text-xs text-white/55">
            Questionnaire deflects (30 days):{" "}
            <span className="font-mono text-[#A78BFA]">
              {deflects !== null ? deflects : "—"}
            </span>
          </p>
          <p className="text-xs text-white/55">
            Badge markdown (copy to README):
          </p>
          <code className="block rounded bg-[#0A0A0A] border border-white/10 p-2 text-[11px] text-white/70 break-all">
            {`![ShieldX Verified](https://shieldstack-api.shieldstalk.workers.dev/api/trust/badge/${slug})`}
          </code>
        </div>
      )}
      {slug && !publicTrust && (
        <p className="mt-4 text-xs text-white/60">
          Your Trust Center slug is <span className="font-mono text-white/70">{slug}</span>. It is private by default.
        </p>
      )}
    </div>
  );
};