"use client";

import { apiBase, authFetch, getToken } from "../../../lib/auth-client";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { useState, useEffect } from "react";

const API = apiBase();

type SessionRow = {
  id: string;
  user_agent?: string | null;
  ip?: string | null;
  created_at?: string | null;
  last_used_at?: string | null;
  is_current?: boolean;
};

function deviceLabel(ua?: string | null): string {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /Chrome\//.test(ua)
      ? "Chrome"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Safari\//.test(ua)
          ? "Safari"
          : "Browser";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Mac OS X|Macintosh/.test(ua)
      ? "macOS"
      : /Android/.test(ua)
        ? "Android"
        : /iPhone|iPad/.test(ua)
          ? "iOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "Unknown OS";
  return `${browser} on ${os}`;
}

function formatWhen(value?: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString();
}

export default function AccountSecurityPage() {
  const [token, setToken] = useState("");
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [setupSecret, setSetupSecret] = useState("");
  const [setupOtpauthUrl, setSetupOtpauthUrl] = useState("");
  const [setupCode, setSetupCode] = useState("");
  const [setupLoading, setSetupLoading] = useState(false);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [mfaModalOpen, setMfaModalOpen] = useState(false);
  const [setupError, setSetupError] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [recoverySaved, setRecoverySaved] = useState(false);
  const [disablePassword, setDisablePassword] = useState("");
  const [disableCode, setDisableCode] = useState("");
  const [disableLoading, setDisableLoading] = useState(false);
  const [cpCurrent, setCpCurrent] = useState("");
  const [cpNew, setCpNew] = useState("");
  const [cpConfirm, setCpConfirm] = useState("");
  const [cpError, setCpError] = useState("");
  const [cpLoading, setCpLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);

  useEffect(() => {
    try { setToken(getToken() || ""); } catch {}
  }, []);

  useEffect(() => {
    if (!token) return;
    authFetch(`${API}/api/auth/mfa/status`, { headers: {} })
      .then((r) => r.json())
      .then((d) => setMfaEnabled(!!d?.enabled))
      .catch(() => {});
    loadSessions();
  }, [token]);

  const flash = (m: string) => { setMsg(m); setTimeout(() => setMsg(null), 4000); };

  async function loadSessions() {
    if (!token) return;
    setSessionsLoading(true);
    try {
      const res = await authFetch(`${API}/api/auth/sessions`, { headers: {} });
      const d = await res.json();
      if (!res.ok) throw new Error(d?.error || "Failed to load sessions");
      const list = Array.isArray(d) ? d : Array.isArray(d?.sessions) ? d.sessions : [];
      setSessions(list);
    } catch {
      flash("Failed to load sessions");
    } finally {
      setSessionsLoading(false);
    }
  }

  const closeMfaModal = () => {
    setMfaModalOpen(false);
    setSetupSecret("");
    setSetupOtpauthUrl("");
    setSetupCode("");
    setSetupError("");
    setRecoveryCodes([]);
    setRecoverySaved(false);
  };

  const startMfaSetup = async () => {
    if (!token) return;
    setSetupLoading(true);
    setSetupError("");
    try {
      const res = await authFetch(`${API}/api/auth/mfa/setup`, { method: "POST", headers: {} });
      const d = await res.json();
      if (res.ok) {
        setSetupSecret(d?.secret || "");
        setSetupOtpauthUrl(d?.otpauth_url || "");
        setSetupCode("");
        setRecoveryCodes([]);
        setRecoverySaved(false);
        setMfaModalOpen(true);
      } else {
        flash(d?.error || "Setup failed");
      }
    } catch {
      flash("Setup failed");
    } finally {
      setSetupLoading(false);
    }
  };

  const verifyMfaSetup = async () => {
    if (!token) return;
    if (setupCode.trim().length < 6) {
      setSetupError("Enter the 6-digit code from your authenticator app.");
      return;
    }
    setVerifyLoading(true);
    setSetupError("");
    try {
      const res = await authFetch(`${API}/api/auth/mfa/verify-setup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: setupCode.trim() }),
      });
      const d = await res.json();
      if (res.ok) {
        setMfaEnabled(true);
        setRecoveryCodes(Array.isArray(d?.recovery_codes) ? d.recovery_codes : []);
        setSetupCode("");
        flash("MFA enabled. Save your recovery codes.");
      } else if (res.status === 400) {
        setSetupError("Invalid code. Check your authenticator app.");
      } else {
        setSetupError(d?.error || "Verification failed");
      }
    } catch {
      setSetupError("Verification failed");
    } finally {
      setVerifyLoading(false);
    }
  };

  const disableMfa = async () => {
    if (!token) return;
    setDisableLoading(true);
    try {
      const res = await authFetch(`${API}/api/auth/mfa/disable`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: disablePassword, code: disableCode }),
      });
      const d = await res.json();
      if (res.ok) {
        setMfaEnabled(false);
        setDisablePassword("");
        setDisableCode("");
        flash("MFA disabled");
      } else {
        flash(d?.error || "Disable failed");
      }
    } catch {
      flash("Disable failed");
    } finally {
      setDisableLoading(false);
    }
  };

  const changePassword = async () => {
    if (!token) return;
    setCpError("");
    if (!cpCurrent) {
      setCpError("Current password is required");
      return;
    }
    if (cpNew.length < 8) {
      setCpError("New password must be at least 8 characters");
      return;
    }
    if (cpNew !== cpConfirm) {
      setCpError("New passwords do not match");
      return;
    }
    setCpLoading(true);
    try {
      const res = await authFetch(`${API}/api/auth/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current_password: cpCurrent, new_password: cpNew }),
      });
      const d = await res.json();
      if (res.ok) {
        setCpCurrent("");
        setCpNew("");
        setCpConfirm("");
        flash("Password changed");
        loadSessions();
      } else {
        flash(d?.error || "Change failed");
      }
    } catch {
      flash("Change failed");
    } finally {
      setCpLoading(false);
    }
  };

  const revokeSession = async (id: string) => {
    if (!token) return;
    try {
      const res = await authFetch(`${API}/api/auth/sessions/${id}`, { method: "DELETE", headers: {} });
      if (!res.ok) throw new Error("Revoke failed");
      await loadSessions();
      flash("Session logged out");
    } catch {
      flash("Revoke failed");
    }
  };

  const revokeAll = async () => {
    if (!token) return;
    try {
      const res = await authFetch(`${API}/api/auth/sessions`, { method: "DELETE", headers: {} });
      if (!res.ok) throw new Error("Revoke failed");
      await loadSessions();
      flash("Other sessions revoked");
    } catch {
      flash("Revoke failed");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA] mb-2">Account</p>
        <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.02em] text-[#FAFAFA] leading-[1.05] mb-2">Security</h1>
        {msg && <p className="text-[12px] text-[#10B981]">{msg}</p>}
      </div>

      {/* MFA card */}
      <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-3">Authentication & 2FA</p>
        <div className="flex items-center justify-between py-3 border-b border-[#27272A]">
          <div>
            <p className="text-[13px] text-[#FAFAFA]">Authenticator App (TOTP)</p>
            <p className="text-[11px] text-[#A1A1AA]">{mfaEnabled ? "Enabled" : "Disabled"}</p>
          </div>
          {!mfaEnabled && (
            <button onClick={startMfaSetup} disabled={setupLoading} className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-[12px] font-medium hover:bg-[#8B5CF6] disabled:opacity-60">
              {setupLoading ? "…" : "Enable"}
            </button>
          )}
        </div>
        {mfaEnabled && (
          <div className="py-3 border-b border-[#27272A] space-y-2">
            <p className="text-[12px] text-[#FAFAFA] mb-2">Disable MFA</p>
            <div className="flex gap-2">
              <input type="password" value={disablePassword} onChange={(e) => setDisablePassword(e.target.value)} placeholder="Current password" className="flex-1 px-3 py-1.5 rounded-lg bg-[#09090B] border border-[#27272A] text-[12px] text-[#FAFAFA] outline-none focus:border-[#7C3AED]" />
              <input value={disableCode} onChange={(e) => setDisableCode(e.target.value)} placeholder="TOTP code" className="flex-1 px-3 py-1.5 rounded-lg bg-[#09090B] border border-[#27272A] text-[12px] text-[#FAFAFA] outline-none focus:border-[#7C3AED]" />
              <button onClick={disableMfa} disabled={disableLoading} className="px-3 py-1.5 rounded-lg bg-[#EF4444] text-white text-[12px] font-medium hover:bg-[#DC2626] disabled:opacity-60">
                {disableLoading ? "…" : "Disable"}
              </button>
            </div>
          </div>
        )}

        {/* Change password */}
        <div className="py-3 border-b border-[#27272A]">
          <p className="text-[13px] text-[#FAFAFA] mb-2">Change Password</p>
          <div className="flex flex-wrap gap-2">
            <input
              type="password"
              name="current_password"
              autoComplete="current-password"
              required
              value={cpCurrent}
              onChange={(e) => { setCpCurrent(e.target.value); if (cpError) setCpError(""); }}
              placeholder="Current password"
              className="flex-1 min-w-[140px] px-3 py-1.5 rounded-lg bg-[#09090B] border border-[#27272A] text-[12px] text-[#FAFAFA] placeholder:text-[#A1A1AA] outline-none focus:border-[#7C3AED]"
            />
            <input
              type="password"
              name="new_password"
              autoComplete="new-password"
              required
              minLength={8}
              value={cpNew}
              onChange={(e) => { setCpNew(e.target.value); if (cpError) setCpError(""); }}
              placeholder="New password (min 8 chars)"
              className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg bg-[#09090B] border border-[#27272A] text-[12px] text-[#FAFAFA] placeholder:text-[#A1A1AA] outline-none focus:border-[#7C3AED]"
            />
            <input
              type="password"
              name="confirm_password"
              autoComplete="new-password"
              required
              minLength={8}
              value={cpConfirm}
              onChange={(e) => { setCpConfirm(e.target.value); if (cpError) setCpError(""); }}
              placeholder="Confirm new password"
              className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg bg-[#09090B] border border-[#27272A] text-[12px] text-[#FAFAFA] placeholder:text-[#A1A1AA] outline-none focus:border-[#7C3AED]"
            />
            <button onClick={changePassword} disabled={cpLoading} className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-[12px] font-medium hover:bg-[#8B5CF6] disabled:opacity-60">
              {cpLoading ? "…" : "Update"}
            </button>
          </div>
          {cpError && <p className="mt-1 text-[11px] text-[#F87171]">{cpError}</p>}
        </div>

        {/* Active sessions */}
        <div className="pt-3">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[13px] text-[#FAFAFA]">Active Sessions</p>
            <button onClick={revokeAll} className="text-[11px] text-[#F87171] hover:underline">Log out all others</button>
          </div>
          {sessionsLoading && <p className="text-[11px] text-[#A1A1AA]">Loading…</p>}
          <div className="space-y-2">
            {sessions.map((s, index) => (
              <div key={s.id} className="flex items-center justify-between gap-3 py-2 border-b border-[#27272A] last:border-0">
                <div className="min-w-0">
                  <p className="text-[12px] text-[#FAFAFA] flex items-center gap-2">
                    <span title={s.user_agent || "Unknown device"}>{deviceLabel(s.user_agent)}</span>
                    {(s.is_current || index === 0) && (
                      <span className="text-[10px] text-[#10B981] border border-[#10B981]/30 rounded px-1.5 py-0.5">This device</span>
                    )}
                  </p>
                  <p className="text-[11px] text-[#A1A1AA]">
                    {s.ip || "unknown IP"} · Created {formatWhen(s.created_at)} · Last used {formatWhen(s.last_used_at)}
                  </p>
                </div>
                <button onClick={() => revokeSession(s.id)} className="text-[11px] text-[#F87171] hover:underline shrink-0">Log out</button>
              </div>
            ))}
            {sessions.length === 0 && !sessionsLoading && <p className="text-[11px] text-[#A1A1AA]">No active sessions</p>}
          </div>
        </div>
      </div>

      {/* API Keys card placeholder */}
      <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-3">Developer CLI & CI/CD API Keys</p>
        <Link href="/dashboard/settings#api-keys" className="text-[12px] text-[#A78BFA] hover:underline">
          Manage API keys →
        </Link>
      </div>

      {mfaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Set up authenticator">
          <div className="w-full max-w-md rounded-2xl border border-[#27272A] bg-[#111115] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-medium text-[#FAFAFA]">Set up authenticator</h3>
              <button onClick={closeMfaModal} className="text-[12px] text-[#A1A1AA] hover:text-white">Close</button>
            </div>
            {recoveryCodes.length > 0 ? (
              <>
                <p className="text-[12px] text-[#A1A1AA]">Save these 10 recovery codes. They are shown once.</p>
                <div data-testid="mfa-recovery-codes" className="grid grid-cols-2 gap-2 rounded-lg border border-[#27272A] bg-[#09090B] p-3 font-mono text-[11px] text-[#FAFAFA]">
                  {recoveryCodes.map((code) => <span key={code}>{code}</span>)}
                </div>
                <label className="flex items-center gap-2 text-[12px] text-[#FAFAFA]">
                  <input type="checkbox" checked={recoverySaved} onChange={(e) => setRecoverySaved(e.target.checked)} />
                  I have saved these
                </label>
                <div className="flex justify-end">
                  <button onClick={closeMfaModal} disabled={!recoverySaved} className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-[12px] font-medium hover:bg-[#8B5CF6] disabled:opacity-50">
                    Done
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-[12px] text-[#A1A1AA]">Scan this QR code with your authenticator app, or enter the secret manually.</p>
                {setupOtpauthUrl && (
                  <div data-testid="mfa-qr" className="inline-block rounded-lg bg-white p-2">
                    <QRCodeSVG value={setupOtpauthUrl} size={180} />
                  </div>
                )}
                <p className="text-[12px] text-[#FAFAFA]">Secret: <span className="font-mono text-[11px]" data-testid="mfa-secret">{setupSecret}</span></p>
                <input
                  value={setupCode}
                  onChange={(e) => { setSetupCode(e.target.value); if (setupError) setSetupError(""); }}
                  placeholder="6-digit code"
                  inputMode="numeric"
                  maxLength={8}
                  className="w-full px-3 py-1.5 rounded-lg bg-[#09090B] border border-[#27272A] text-[12px] text-[#FAFAFA] outline-none focus:border-[#7C3AED]"
                />
                {setupError && <p className="text-[11px] text-[#F87171]">{setupError}</p>}
                <div className="flex justify-end gap-2">
                  <button onClick={closeMfaModal} className="px-3 py-1.5 rounded-lg border border-[#27272A] text-[#A1A1AA] text-[12px]">Cancel</button>
                  <button onClick={verifyMfaSetup} disabled={verifyLoading} className="px-3 py-1.5 rounded-lg bg-[#7C3AED] text-white text-[12px] font-medium hover:bg-[#8B5CF6] disabled:opacity-60">
                    {verifyLoading ? "Verifying…" : "Verify"}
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
