"use client";

import { apiBase } from "../../lib/auth-client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";

const API = apiBase();

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [password, setPassword] = useState("");
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    try {
      const res = await fetch(`${API}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, new_password: password }),
      });
      if (res.ok) {
        setSuccess(true);
      } else {
        const d = await res.json();
        setError(d.error || "Reset failed.");
      }
    } catch {
      setError("Network error.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0B0E14] text-[#F8FAFC]">
      <div className="w-full max-w-md p-6">
        <div className="rounded-xl border border-white/7 bg-[#111827] p-8">
          {success ? (
            <div className="text-center">
              <div className="text-3xl mb-3 text-[#22C55E]">✓</div>
              <h2 className="text-lg font-medium text-[#F8FAFC] mb-2">Password reset</h2>
              <p className="text-sm text-[#94A3B8] mb-4">Your password has been reset successfully. You can now login.</p>
              <a href="/login" className="inline-block rounded-lg bg-[#6E56CF] px-4 py-2 text-sm font-medium text-white hover:bg-[#8B74E8]">Go to login</a>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h1 className="font-[var(--font-instrument-serif)] text-2xl text-[#F8FAFC] mb-2">Reset password</h1>
              {token && (
                <p className="text-sm text-[#94A3B8] mb-6">
                  Enter a new password (min 8 characters, not a common password).
                </p>
              )}
              {error && <p className="text-sm text-[#F87171]">{error}</p>}
              <input
                type="password"
                placeholder="New password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/7 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#6E56CF] focus:outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-[#6E56CF] px-4 py-2 text-sm font-medium text-white hover:bg-[#8B74E8]"
              >
                Reset password
              </button>
              <a href="/login" className="block text-center text-sm text-[#94A3B8] hover:text-[#F8FAFC]">Back to login</a>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#0B0E14] text-[#F8FAFC]">Loading…</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}