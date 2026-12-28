"use client";

import { apiBase } from "../../lib/auth-client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Redirect already-logged-in users to dashboard
  useEffect(() => {
    try {
      if (localStorage.getItem("token")) {
        router.replace(localStorage.getItem("auditor_mode") === "1" ? "/auditor" : "/dashboard");
      }
    } catch (e) {
      console.error("Login page auth check failed:", e);
    }
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const API = apiBase();
      const res = await fetch(`${API}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.status === 401) {
        setError("Invalid credentials");
        setLoading(false);
        return;
      }
      if (res.ok) {
        localStorage.setItem("token", data.token);
        if (data.refresh_token) {
          localStorage.setItem("refresh_token", data.refresh_token);
        }
        localStorage.setItem("superadmin", JSON.stringify(data?.user?.is_superadmin === true));
        if (data?.user?.role === "auditor") {
          localStorage.setItem("auditor_mode", "1");
          router.push("/auditor");
          return;
        }
        localStorage.removeItem("auditor_mode");
        router.push("/dashboard");
        return;
      }
      setError(data.error || "Login failed");
    } catch {
      setError("Network error");
    }
    setLoading(false);
  };

  return (
    <main
      className="w-full min-h-[100svh] bg-[#0A0A0A] text-white flex items-center justify-center px-6 py-16"
    >
      <div className="w-full max-w-[420px] rounded-[30px] border border-white/10 bg-[#0D0D12] p-8">
        <h1 className="font-display text-xl text-center mb-6">Sign in</h1>

        <form onSubmit={handleLogin} className="space-y-4">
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
              autoComplete="current-password"
              className="w-full bg-transparent border-b-2 border-white/12 focus:border-[#A78BFA] focus:outline-none placeholder-white/40 py-2 text-white transition-colors"
              placeholder="••••••••"
            />
          </div>

          {error && <p className="text-xs text-red-500/60">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#F5F3EF] text-[#0A0A0A] py-3 text-sm font-medium mt-6"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            href="/signup"
            className="text-sm uppercase tracking-widest text-white/60 hover:text-white transition"
          >
            Create free account
          </Link>
        </div>
      </div>
    </main>
  );
}