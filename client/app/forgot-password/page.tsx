"use client";

import { apiBase } from "../../lib/auth-client";

import { useState } from "react";

const API = apiBase();

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch(`${API}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setSent(true);
    } catch {
      setSent(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0B0E14] text-[#F8FAFC]">
      <div className="w-full max-w-md p-6">
        <div className="rounded-xl border border-white/7 bg-[#111827] p-8">
          <h1 className="font-[var(--font-instrument-serif)] text-2xl text-[#F8FAFC] mb-2">Forgot password</h1>
          <p className="text-sm text-[#94A3B8] mb-6">Enter your email and we'll send you a reset link.</p>
          {sent ? (
            <div className="text-center">
              <div className="text-3xl mb-3 text-[#22C55E]">✓</div>
              <p className="text-sm text-[#94A3B8]">Check your email for a reset link.</p>
              <a href="/login" className="inline-block mt-4 text-sm text-[#6E56CF] hover:underline">Back to login</a>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg bg-[#0B0E14] border border-white/7 text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:border-[#6E56CF] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#6E56CF] px-4 py-2 text-sm font-medium text-white hover:bg-[#8B74E8] disabled:opacity-50"
              >
                {loading ? "Sending…" : "Send reset link"}
              </button>
              <a href="/login" className="block text-center text-sm text-[#94A3B8] hover:text-[#F8FAFC]">Back to login</a>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}