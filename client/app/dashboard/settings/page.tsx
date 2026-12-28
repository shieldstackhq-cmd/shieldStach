"use client";

import { apiBase, authFetch, getToken } from "../../../lib/auth-client";

import { useState, useEffect } from "react";
import ApiKeysCard from "../components/ApiKeysCard";

const API = apiBase();

export default function SettingsPage() {
  const [token, setToken] = useState("");
  // workspace profile
  const [orgName, setOrgName] = useState("");
  const [targetDomain, setTargetDomain] = useState("");
  const [securityEmail, setSecurityEmail] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  // notifications
  const [slack, setSlack] = useState(false);
  const [email, setEmail] = useState(true);
  const [webhook, setWebhook] = useState("");
  const [existingWebhookId, setExistingWebhookId] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    try { setToken(getToken() || ""); } catch {}
  }, []);

  useEffect(() => {
    if (!token) return;
    authFetch(`${API}/api/tenants/me`, { headers: {} })
      .then((r) => r.json())
      .then((d) => {
        setOrgName(d?.name || "");
        const tcc = d?.trust_center_config || {};
        setTargetDomain(tcc?.primary_target_domain || "");
        setSecurityEmail(tcc?.security_contact_email || "");
        setLogoUrl(tcc?.logo_url || "");
      })
      .catch(() => {});
    authFetch(`${API}/api/webhooks`, { headers: {} })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d) && d.length > 0) {
          setWebhook(d[0].url || "");
          setExistingWebhookId(d[0].id);
        }
      })
      .catch(() => {});
  }, [token]);

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(null), 3000); };

  const patchTenant = async (body: any) => {
    const res = await authFetch(`${API}/api/tenants/me`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return res.ok;
  };

  const saveOrgName = async () => {
    setSaving("org");
    const ok = await patchTenant({ name: orgName });
    setSaving(null);
    flash(ok ? "Organization name saved" : "Save failed");
  };
  const saveTargetDomain = async () => {
    setSaving("domain");
    const ok = await patchTenant({ trust_center_config: { primary_target_domain: targetDomain } });
    setSaving(null);
    flash(ok ? "Target domain saved" : "Save failed");
  };
  const saveSecurityEmail = async () => {
    setSaving("email");
    const ok = await patchTenant({ trust_center_config: { security_contact_email: securityEmail } });
    setSaving(null);
    flash(ok ? "Security email saved" : "Save failed");
  };
  const saveLogo = async () => {
    setSaving("logo");
    const ok = await patchTenant({ trust_center_config: { logo_url: logoUrl } });
    setSaving(null);
    flash(ok ? "Logo URL saved" : "Save failed");
  };
  const saveWebhook = async () => {
    setSaving("webhook");
    try {
      if (existingWebhookId) {
        await authFetch(`${API}/api/webhooks/${existingWebhookId}`, {
          method: "DELETE",
          headers: {},
        });
      }
      const res = await authFetch(`${API}/api/webhooks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: webhook, events: [] }),
      });
      const d = await res.json();
      if (d?.id) setExistingWebhookId(d.id);
      setSaving(null);
      flash(res.ok ? "Webhook saved" : "Save failed");
    } catch {
      setSaving(null);
      flash("Save failed");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA] mb-2">Account</p>
        <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.02em] text-[#FAFAFA] leading-[1.05] mb-2">Settings</h1>
        {msg && <p className="text-[12px] text-[#10B981]">{msg}</p>}
      </div>

      {/* Auditor read-only room */}
      <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-2">Auditor read-only room</p>
        <p className="text-[13px] leading-relaxed text-[#A1A1AA] mb-3">
          Invite an auditor by email for read-only access to your evidence for up to 90 days. Read-only,
          scoped to your tenant, revocable at any time from Team.
        </p>
        <a href="/dashboard/team" className="text-[12px] text-[#A78BFA] hover:underline">
          Manage auditors in Team →
        </a>
      </div>

      {/* Workspace profile */}
      <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-3">Workspace Profile</p>
        <div className="space-y-3">
          <div>
            <label className="text-[11px] text-[#A1A1AA] mb-1 block">Organization Name</label>
            <div className="flex gap-2">
              <input value={orgName} onChange={(e) => setOrgName(e.target.value)} className="flex-1 px-3 py-1.5 rounded-lg bg-[#09090B] border border-[#27272A] text-[13px] text-[#FAFAFA] outline-none focus:border-[#7C3AED]" />
              <button onClick={saveOrgName} disabled={saving === "org"} className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-[12px] font-medium hover:bg-[#8B5CF6] disabled:opacity-60">
                {saving === "org" ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
          <div>
            <label className="text-[11px] text-[#A1A1AA] mb-1 block">Primary Target Domain</label>
            <div className="flex gap-2">
              <input value={targetDomain} onChange={(e) => setTargetDomain(e.target.value)} placeholder="https://example.com" className="flex-1 px-3 py-1.5 rounded-lg bg-[#09090B] border border-[#27272A] text-[13px] text-[#FAFAFA] placeholder:text-[#A1A1AA] outline-none focus:border-[#7C3AED]" />
              <button onClick={saveTargetDomain} disabled={saving === "domain"} className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-[12px] font-medium hover:bg-[#8B5CF6] disabled:opacity-60">
                {saving === "domain" ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
          <div>
            <label className="text-[11px] text-[#A1A1AA] mb-1 block">Security Contact Email</label>
            <div className="flex gap-2">
              <input value={securityEmail} onChange={(e) => setSecurityEmail(e.target.value)} placeholder="security@example.com" className="flex-1 px-3 py-1.5 rounded-lg bg-[#09090B] border border-[#27272A] text-[13px] text-[#FAFAFA] placeholder:text-[#A1A1AA] outline-none focus:border-[#7C3AED]" />
              <button onClick={saveSecurityEmail} disabled={saving === "email"} className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-[12px] font-medium hover:bg-[#8B5CF6] disabled:opacity-60">
                {saving === "email" ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
          <div>
            <label className="text-[11px] text-[#A1A1AA] mb-1 block">Company Logo URL</label>
            <div className="flex gap-2">
              <input value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://example.com/logo.png" className="flex-1 px-3 py-1.5 rounded-lg bg-[#09090B] border border-[#27272A] text-[13px] text-[#FAFAFA] placeholder:text-[#A1A1AA] outline-none focus:border-[#7C3AED]" />
              <button onClick={saveLogo} disabled={saving === "logo"} className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-[12px] font-medium hover:bg-[#8B5CF6] disabled:opacity-60">
                {saving === "logo" ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Notifications & Webhooks */}
      <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-3">Notifications & Webhooks</p>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-[#27272A]">
            <span className="text-[13px] text-[#FAFAFA]">Slack alerts on Critical/High Scan Findings</span>
            <button onClick={() => setSlack(!slack)} className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${slack ? "bg-[#7C3AED]" : "bg-[#27272A]"}`}>
              <span className={`inline-block h-4 w-4 rounded-full bg-white transition-transform mt-0.5 ${slack ? "translate-x-4 ml-0.5" : "translate-x-0.5"}`} />
            </button>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-[#27272A]">
            <span className="text-[13px] text-[#FAFAFA]">Email alerts on Trust Center Link Viewed by Buyer</span>
            <button onClick={() => setEmail(!email)} className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${email ? "bg-[#7C3AED]" : "bg-[#27272A]"}`}>
              <span className={`inline-block h-4 w-4 rounded-full bg-white transition-transform mt-0.5 ${email ? "translate-x-4 ml-0.5" : "translate-x-0.5"}`} />
            </button>
          </div>
          <div>
            <label className="text-[11px] text-[#A1A1AA] mb-1 block">Webhook URL</label>
            <div className="flex gap-2">
              <input value={webhook} onChange={(e) => setWebhook(e.target.value)} placeholder="https://hooks.slack.com/…" className="flex-1 px-3 py-1.5 rounded-lg bg-[#09090B] border border-[#27272A] text-[13px] text-[#FAFAFA] placeholder:text-[#A1A1AA] outline-none focus:border-[#7C3AED]" />
              <button onClick={saveWebhook} disabled={saving === "webhook"} className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-[12px] font-medium hover:bg-[#8B5CF6] disabled:opacity-60">
                {saving === "webhook" ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* API keys */}
      <div id="api-keys" className="bg-[#111115] border border-[#27272A] rounded-lg p-5 scroll-mt-6">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-3">API Keys</p>
        <ApiKeysCard token={token} />
      </div>

      {/* Danger zone */}
      <div className="bg-[#111115] border border-[rgba(239,68,68,0.3)] rounded-lg p-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#F87171] mb-3">Danger Zone</p>
        <p className="text-[13px] text-[#A1A1AA] mb-3">Permanently delete workspace data.</p>
        <button className="px-4 py-2 rounded-lg bg-[rgba(239,68,68,0.12)] text-[#F87171] text-sm font-medium border border-[rgba(239,68,68,0.3)] hover:bg-[rgba(239,68,68,0.2)] transition-colors">
          Delete Workspace Data
        </button>
      </div>
    </div>
  );
}
