"use client";

import { apiBase, authFetch } from "../../lib/auth-client";

import { useState, useEffect } from "react";
import { AlertTriangle } from "lucide-react";

const API = apiBase();

export default function VerificationBanner({ token }: { token: string }) {
  const [emailVerified, setEmailVerified] = useState<boolean | null>(null);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!token) return;
    authFetch(`${API}/api/tenants/me`, {
      headers: {},
    })
      .then((r) => r.json())
      .then((d) => {
        setEmailVerified(d?.email_verified ?? false);
      })
      .catch(() => {
        setEmailVerified(true);
      });
  }, [token]);

  const handleResend = async () => {
    if (sending) return;
    setSending(true);
    try {
      await authFetch(`${API}/api/auth/resend-verification`, {
        method: "POST",
        headers: {},
      });
      setSent(true);
      setTimeout(() => setSent(false), 5000);
    } finally {
      setSending(false);
    }
  };

  if (emailVerified !== false) return null;

  return (
    <div className="mb-6 rounded-lg bg-amber-500/10 border border-amber-500/30 px-4 py-3 flex items-center justify-between gap-4">
      <div className="flex items-center gap-2 min-w-0">
        <AlertTriangle size={16} className="text-amber-400 shrink-0" />
        <span className="text-[13px] text-amber-200">
          Your email is not verified yet. Verify to unlock all features.
        </span>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        {sent && (
          <span className="text-[12px] text-amber-200">Sent — check your inbox</span>
        )}
        <button
          onClick={handleResend}
          disabled={sending}
          className="bg-amber-500/20 text-amber-200 hover:bg-amber-500/30 px-3 py-1 rounded-full text-[12px] font-medium transition-colors disabled:opacity-60"
        >
          Resend verification email
        </button>
      </div>
    </div>
  );
}
