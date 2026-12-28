"use client";

import { apiBase } from "../../lib/auth-client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tenantName, setTenantName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [isPilot, setIsPilot] = useState(false);
  const [pilotStatus, setPilotStatus] = useState("");

  useEffect(() => {
    try {
      setIsPilot(new URLSearchParams(window.location.search).get("pilot") === "1");
    } catch {
      // fail-open: query string is unavailable
    }
  }, []);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const API = apiBase();
      const res = await fetch(`${API}/api/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, tenant_name: tenantName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Signup failed");
        setLoading(false);
        return;
      }
      const token = data.token;
      localStorage.setItem("token", token);
      if (data.refresh_token) {
        localStorage.setItem("refresh_token", data.refresh_token);
      }
      localStorage.setItem("superadmin", JSON.stringify(data?.user?.is_superadmin === true));

      if (isPilot && token) {
        try {
          const activateRes = await fetch(`${API}/api/pilot/activate`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({}),
          });
          const activateData = await activateRes.json().catch(() => ({}));
          if (activateRes.ok) {
            setPilotStatus("Pilot activated. Ends in 30 days.");
          } else if (
            activateRes.status === 409 &&
            (activateData?.error === "pilot_already_active" || activateData?.error === "pilot_already_used")
          ) {
            setPilotStatus(
              activateData.error === "pilot_already_active"
                ? "Pilot is already active on this workspace. Opening your dashboard…"
                : "This workspace already used its pilot. Opening your dashboard…"
            );
          } else {
            setPilotStatus("Pilot could not be activated. Opening your dashboard…");
          }
        } catch {
          // fail-open: the account exists, so continue to the dashboard
          setPilotStatus("Pilot could not be activated. Opening your dashboard…");
        }
        await new Promise((resolve) => setTimeout(resolve, 900));
      }

      router.push("/dashboard");
    } catch {
      setError("Network error");
      setLoading(false);
    }
  };

  return (
    <main
      className="w-full min-h-[100svh] bg-[#0A0A0A] text-white flex items-center justify-center px-6 py-16"
    >
      <div className="w-full max-w-[420px] rounded-[30px] border border-white/10 bg-[#0D0D12] p-8">
        <h1 className="font-display text-xl text-center mb-6">
          {isPilot ? "Start your free pilot" : "Create free account"}
        </h1>

        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label className="block text-sm uppercase tracking-widest text-white/60 mb-2">
              Email
            </label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              autoComplete="email"
              className="w-full bg-transparent border-b-2 border-white/12 focus:border-[#A78BFA] focus:outline-none placeholder-white/40 py-2 text-white transition-colors"
              placeholder="name@company.com"
            />
          </div>

          <div>
            <label className="block text-sm uppercase tracking-widest text-white/60 mb-2">
              Password
            </label>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              autoComplete="new-password"
              className="w-full bg-transparent border-b-2 border-white/12 focus:border-[#A78BFA] focus:outline-none placeholder-white/40 py-2 text-white transition-colors"
              placeholder="••••••••"
            />
          </div>

          <div>
            <label className="block text-sm uppercase tracking-widest text-white/60 mb-2">
              Tenant name
            </label>
            <input
              value={tenantName}
              onChange={(e) => setTenantName(e.target.value)}
              type="text"
              autoComplete="organization"
              className="w-full bg-transparent border-b-2 border-white/12 focus:border-[#A78BFA] focus:outline-none placeholder-white/40 py-2 text-white transition-colors"
              placeholder="My SaaS Startup"
            />
          </div>

          {error && <p className="text-xs text-red-500/60">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#F5F3EF] text-[#0A0A0A] py-3 text-sm font-medium mt-6"
          >
            {loading ? "Creating account..." : isPilot ? "Start free pilot" : "Start free"}
          </button>
        </form>

        {isPilot && (
          <p className="mt-4 rounded-xl border border-[#A78BFA]/30 bg-[#A78BFA]/10 px-3 py-2 text-xs leading-relaxed text-[#FAFAFA]">
            You&apos;re signing up for the 30-day free pilot. All Growth features. No card. After 30
            days your account downgrades to Free unless you upgrade.
          </p>
        )}

        {pilotStatus && (
          <p role="status" className="mt-3 text-xs text-[#A78BFA] text-center">
            {pilotStatus}
          </p>
        )}

        <p className="mt-6 text-xs text-white/60 text-center">
          {isPilot
            ? "No credit card. 30 days of Growth features."
            : "No credit card. 1 free scan per month."}
        </p>

        <div className="mt-4 text-center">
          <Link
            href="/login"
            className="text-sm uppercase tracking-widest text-white/60 hover:text-white transition"
          >
            Sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
