"use client";

import { apiBase } from "../../../lib/auth-client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const API = apiBase();

type InvitePreview = {
  tenant_name: string;
  email: string;
  invite_expires_at: string;
  access_expires_at: string;
  access_days: number;
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function AuditorAcceptPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [invite, setInvite] = useState<InvitePreview | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [loading, setLoading] = useState(true);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let t = "";
    try {
      t = new URLSearchParams(window.location.search).get("token") || "";
    } catch {
      // fail-open: treat as missing token
    }
    setToken(t);
    if (!t) {
      setInvalid(true);
      setLoading(false);
      return;
    }
    fetch(`${API}/api/auth/auditor-invite?token=${encodeURIComponent(t)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("invalid");
        return res.json();
      })
      .then((d: InvitePreview) => {
        setInvite(d);
      })
      .catch(() => {
        setInvalid(true);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${API}/api/auth/accept-auditor-invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError("This invitation is invalid or expired.");
        setSubmitting(false);
        return;
      }
      localStorage.setItem("token", data.token);
      localStorage.setItem("auditor_mode", "1");
      localStorage.removeItem("refresh_token");
      router.push("/auditor");
    } catch {
      setError("Network error. Try again.");
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-[100svh] w-full items-center justify-center bg-[#0A0A0A] px-6 py-16 text-white">
      <div className="w-full max-w-[460px] rounded-[30px] border border-white/10 bg-[#0D0D12] p-8">
        <p className="mb-2 text-[11px] uppercase tracking-[0.2em] text-[#A78BFA]">READ-ONLY AUDITOR ROOM</p>
        <h1 className="mb-4 font-display text-2xl leading-tight">Accept auditor invitation</h1>

        {loading && <p className="text-sm text-[#A1A1AA]">Checking invitation…</p>}

        {!loading && invalid && (
          <div>
            <p className="text-sm leading-relaxed text-[#FAFAFA]">
              This invitation is invalid or expired.
            </p>
            <a
              href="mailto:?subject=Please%20send%20a%20new%20ShieldX%20auditor%20invite"
              className="mt-4 inline-block text-sm text-[#A78BFA] underline-offset-4 hover:underline"
            >
              Email the tenant owner
            </a>
            <div className="mt-6">
              <Link href="/" className="text-xs uppercase tracking-widest text-white/60 hover:text-white transition">
                Back to ShieldX
              </Link>
            </div>
          </div>
        )}

        {!loading && !invalid && invite && (
          <>
            <p className="mb-6 text-sm leading-relaxed text-[#FAFAFA]">
              You&apos;ve been invited by {invite.tenant_name} to review their security evidence.
              Read-only access. {invite.access_days} days. Your access expires on{" "}
              {formatDate(invite.access_expires_at)}.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm uppercase tracking-widest text-white/60">
                  Password
                </label>
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  className="w-full border-b-2 border-white/12 bg-transparent py-2 text-white transition-colors placeholder-white/40 focus:border-[#A78BFA] focus:outline-none"
                  placeholder="At least 8 characters"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm uppercase tracking-widest text-white/60">
                  Confirm password
                </label>
                <input
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  className="w-full border-b-2 border-white/12 bg-transparent py-2 text-white transition-colors placeholder-white/40 focus:border-[#A78BFA] focus:outline-none"
                  placeholder="Repeat your password"
                />
              </div>

              {error && <p className="text-xs text-[#F87171]">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="mt-4 w-full rounded-full bg-[#A78BFA] py-3 text-sm font-medium text-[#0A0A0A] transition hover:bg-[#C4B5FD] disabled:opacity-60"
              >
                {submitting ? "Creating access…" : "Accept and open read-only room"}
              </button>
            </form>

            <p className="mt-5 text-xs leading-relaxed text-[#A1A1AA]">
              Read-only access to approved answers, compliance task evidence, and scan findings. You
              cannot edit data or see billing, team management, or keys.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
