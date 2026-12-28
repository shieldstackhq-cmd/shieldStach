"use client";

import { apiBase, authFetch, getToken } from "../../../lib/auth-client";

import { useCallback, useEffect, useState } from "react";
import Badge from "../../../components/dashboard/Badge";

const API = apiBase();

type Member = { id: string; email: string; role: string; created_at: string };
type Auditor = {
  id: string;
  email: string;
  created_at: string;
  auditor_expires_at: string | null;
  last_login_at: string | null;
};
type InviteResult = {
  invite_url: string;
  expires_at: string;
  email_sent: boolean;
  message?: string;
};

function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function TeamPage() {
  const [members, setMembers] = useState<Member[]>([]);
  const [auditors, setAuditors] = useState<Auditor[]>([]);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [inviteResult, setInviteResult] = useState<InviteResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!getToken()) return;
    try {
      const [membersRes, auditorsRes] = await Promise.all([
        authFetch(`${API}/api/tenants/members`, { headers: {} }),
        authFetch(`${API}/api/tenants/auditors`, { headers: {} }),
      ]);
      if (membersRes.ok) {
        const m = await membersRes.json();
        setMembers((Array.isArray(m) ? m : []).filter((x: Member) => x.role !== "auditor"));
      }
      if (auditorsRes.ok) {
        const a = await auditorsRes.json();
        setAuditors(Array.isArray(a) ? a : []);
      } else if (auditorsRes.status === 403) {
        setError("Only admins and owners can view auditors.");
      }
    } catch {
      setError("Failed to load team data.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const copyInvite = async () => {
    if (!inviteResult?.invite_url) return;
    try {
      await navigator.clipboard.writeText(inviteResult.invite_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const inviteAuditor = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviting(true);
    setInviteError("");
    setInviteResult(null);
    setCopied(false);
    try {
      const res = await authFetch(`${API}/api/tenants/auditors/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ auditor_email: inviteEmail }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setInviteError(data?.error === "plan_forbidden" ? "Auditor access requires Starter or Growth." : data?.error || "Invite failed");
        setInviting(false);
        return;
      }
      setInviteResult(data);
      await load();
    } catch {
      setInviteError("Network error");
    }
    setInviting(false);
  };

  const revokeAuditor = async (id: string) => {
    setBusyId(id);
    try {
      const res = await authFetch(`${API}/api/tenants/auditors/${id}`, { method: "DELETE", headers: {} });
      if (res.ok) await load();
    } catch {
      // fail-open: refresh button state only
    }
    setBusyId(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-[11px] uppercase tracking-[0.2em] text-[#A78BFA]">Collaboration</p>
        <h1 className="mb-2 text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.05] tracking-[-0.02em] text-[#FAFAFA]">
          Team
        </h1>
      </div>

      {error && <p className="text-xs text-[#F87171]">{error}</p>}

      <div className="rounded-lg border border-[#27272A] bg-[#111115] p-5">
        <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">Members</p>
        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-[#27272A] text-[11px] uppercase tracking-widest text-[#A1A1AA]">
              <th className="px-3 py-2 text-left">Email</th>
              <th className="px-3 py-2 text-left">Role</th>
              <th className="px-3 py-2 text-left">Joined</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id} className="border-b border-[#27272A] last:border-0 hover:bg-[#18181F]">
                <td className="px-3 py-2 font-medium text-[#FAFAFA]">{m.email}</td>
                <td className="px-3 py-2">
                  <Badge variant={m.role === "owner" ? "default" : "running"}>{m.role}</Badge>
                </td>
                <td className="px-3 py-2 text-[11px] text-[#A1A1AA]">{formatDate(m.created_at)}</td>
              </tr>
            ))}
            {members.length === 0 && (
              <tr>
                <td colSpan={3} className="px-3 py-6 text-center text-xs text-[#A1A1AA]">
                  No members loaded.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="rounded-lg border border-[#27272A] bg-[#111115] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA]">Auditors</p>
            <p className="mt-1 text-xs text-[#A1A1AA]">
              Read-only evidence room. 90 days by default. Scoped to your tenant. Revocable at any time.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setModalOpen(true);
              setInviteResult(null);
              setInviteError("");
            }}
            className="rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#8B5CF6]"
          >
            Invite auditor
          </button>
        </div>

        <table className="w-full text-[13px]">
          <thead>
            <tr className="border-b border-[#27272A] text-[11px] uppercase tracking-widest text-[#A1A1AA]">
              <th className="px-3 py-2 text-left">Email</th>
              <th className="px-3 py-2 text-left">Invited</th>
              <th className="px-3 py-2 text-left">Expires</th>
              <th className="px-3 py-2 text-left">Last login</th>
              <th className="px-3 py-2 text-left"></th>
            </tr>
          </thead>
          <tbody>
            {auditors.map((a) => (
              <tr key={a.id} className="border-b border-[#27272A] last:border-0 hover:bg-[#18181F]">
                <td className="px-3 py-2 font-medium text-[#FAFAFA]">{a.email}</td>
                <td className="px-3 py-2 text-[11px] text-[#A1A1AA]">{formatDate(a.created_at)}</td>
                <td className="px-3 py-2 text-[11px] text-[#A1A1AA]">{formatDate(a.auditor_expires_at)}</td>
                <td className="px-3 py-2 text-[11px] text-[#A1A1AA]">{formatDate(a.last_login_at)}</td>
                <td className="px-3 py-2 text-right">
                  <button
                    type="button"
                    onClick={() => revokeAuditor(a.id)}
                    disabled={busyId === a.id}
                    className="text-[11px] text-[#A78BFA] hover:underline disabled:opacity-60"
                  >
                    {busyId === a.id ? "Revoking…" : "Revoke"}
                  </button>
                </td>
              </tr>
            ))}
            {auditors.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-xs text-[#A1A1AA]">
                  No auditors invited yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
          <div className="w-full max-w-[460px] rounded-[22px] border border-[#27272A] bg-[#0D0D12] p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-medium text-[#FAFAFA]">Invite auditor</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-xs text-[#A1A1AA] hover:text-white"
              >
                Close
              </button>
            </div>

            {!inviteResult && (
              <form onSubmit={inviteAuditor} className="space-y-4">
                <div>
                  <label className="mb-1 block text-[11px] uppercase tracking-widest text-[#A1A1AA]">
                    Auditor email
                  </label>
                  <input
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="auditor@firm.com"
                    className="w-full rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 text-[13px] text-[#FAFAFA] outline-none placeholder:text-[#A1A1AA] focus:border-[#7C3AED]"
                  />
                </div>
                {inviteError && <p className="text-xs text-[#F87171]">{inviteError}</p>}
                <button
                  type="submit"
                  disabled={inviting}
                  className="w-full rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#8B5CF6] disabled:opacity-60"
                >
                  {inviting ? "Creating invite…" : "Create read-only invite"}
                </button>
              </form>
            )}

            {inviteResult && (
              <div className="space-y-4">
                <p
                  className={`text-xs ${
                    inviteResult.email_sent ? "text-[#10B981]" : "text-[#EAB308]"
                  }`}
                >
                  {inviteResult.email_sent
                    ? "Email sent"
                    : "Email not configured — copy the link"}
                </p>
                <div className="flex gap-2">
                  <input
                    readOnly
                    value={inviteResult.invite_url}
                    className="flex-1 rounded-lg border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-[11px] text-[#FAFAFA]"
                  />
                  <button
                    type="button"
                    onClick={copyInvite}
                    className="rounded-lg border border-[#27272A] px-3 py-2 text-xs text-[#FAFAFA] hover:border-[#7C3AED]"
                  >
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
                <p className="text-xs text-[#A1A1AA]">
                  Invite expires {formatDate(inviteResult.expires_at)}. Read-only access lasts 90 days
                  after acceptance.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
