"use client";

import { useState, useEffect } from "react";
import { CreditCard, Check } from "lucide-react";
import Card from "../../../components/dashboard/Card";
import { initializePaddle } from "@paddle/paddle-js";
import { apiBase, getToken, authFetch } from "../../../lib/auth-client";

const API = apiBase();

export default function BillingCard() {
  const [plan, setPlan] = useState("free");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [configured, setConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    const fetchStatus = async () => {
      const t = typeof window !== "undefined"
        ? getToken()
        : null;
      if (!t) {
        setError("Session expired. Please log in again.");
        setLoading(false);
        return;
      }
      try {
        const res = await authFetch(`${API}/api/billing/status`, {
          headers: {},
        });
        if (res.status === 401) {
          localStorage.removeItem("token");
          window.location.href = "/login";
          return;
        }
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        // CRITICAL: gate on API response ONLY, never on build-time env var
        setConfigured(Boolean(data.configured));
        setPlan(data.plan || "free");
        setError("");
      } catch (e: any) {
        setError(e?.message || "Failed to load billing status");
        // Do NOT set configured to false on error — keep it null (unknown)
      } finally {
        setLoading(false);
      }
    };
    fetchStatus();
  }, []);

  const handleUpgrade = async (p: "starter" | "growth") => {
    setError("");
    const token = typeof window !== "undefined" ? getToken() : null;
    if (!token) {
      setError("Your session expired. Please log in again.");
      return;
    }
    try {
      const res = await authFetch(`${API}/api/billing/checkout-session`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ plan: p }),
      });
      const data = await res.json();
      const url =
        data?.url ||
        data?.checkout_url ||
        data?.data?.url ||
        data?.data?.checkout?.url;
      const transactionId = data?.transaction_id;

      if (!res.ok || (!url && !transactionId)) {
        const detail =
          typeof data?.detail === "string"
            ? data.detail
            : data?.error || `HTTP ${res.status}`;
        setError(detail);
        return;
      }

      // Prefer Paddle.js overlay using transactionId, but fall back to redirect
      const clientToken = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
      if (clientToken && transactionId) {
        try {
          const paddle = await initializePaddle({
            environment:
              process.env.NEXT_PUBLIC_PADDLE_ENV === "live"
                ? "production"
                : "sandbox",
            token: clientToken,
          });
          if (paddle) {
            await paddle.Checkout.open({ transactionId });
            return;
          }
        } catch (e) {
          // fall through to redirect
        }
      }
      // Fallback: redirect to Paddle-hosted checkout URL (works even without client token)
      if (url) {
        window.location.href = url;
        return;
      }
      return;
    } catch (e: any) {
      setError(e?.message || "Checkout failed");
      return;
    }
  };

  const handleManage = async () => {
    setError("");
    const token = typeof window !== "undefined" ? getToken() : null;
    if (!token) {
      setError("Your session expired. Please log in again.");
      return;
    }
    try {
      const res = await authFetch(`${API}/api/billing/portal`, {
        headers: {},
      });
      const data = await res.json();
      const url = data?.url || data?.data?.url;
      if (!res.ok || !url) {
        const detail =
          typeof data?.detail === "string"
            ? data.detail
            : data?.error || `HTTP ${res.status}`;
        setError(detail);
        return;
      }
      window.location.href = url;
      return;
    } catch (e: any) {
      setError(e?.message || "Failed to open portal");
      return;
    }
  };

  if (loading) {
    return (
      <Card className="animate-pulse">
        <p className="text-sm text-white/60">Loading billing…</p>
      </Card>
    );
  }

  if (configured === false) {
    return (
      <Card>
        <div className="flex items-start gap-4">
          <CreditCard size={20} className="text-white/60 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="text-[14px] font-medium text-[#F5F3EF]">
              Billing not configured
            </p>
            <p className="text-[13px] text-white/60 mt-1">
              Contact{" "}
              <a
                href="mailto:founder@shieldstack.dev"
                className="text-[#A78BFA] hover:text-[#C4B5FD] transition-colors"
              >
                founder@shieldstack.dev
              </a>
              to enable paid plans.
            </p>
          </div>
        </div>
        {error && <p className="text-[13px] text-red-400 mt-3">{error}</p>}
      </Card>
    );
  }

  if (configured === null) {
    // Fetch failed or not yet loaded — show error if any
    return (
      <Card>
        <div className="flex items-start gap-4">
          <CreditCard size={20} className="text-white/60 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="text-[14px] font-medium text-[#F5F3EF]">
              Could not load billing status
            </p>
            {error && <p className="text-[13px] text-red-400 mt-1">{error}</p>}
          </div>
        </div>
      </Card>
    );
  }

  if (plan === "free") {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <div className="flex flex-col h-full">
              <p className="text-[11px] uppercase tracking-[0.2em] text-white/60 mb-2">
                Starter
              </p>
              <div className="flex items-baseline gap-1 mb-4">
                <span className="text-2xl font-semibold text-[#F5F3EF]">$299</span>
                <span className="text-[13px] text-white/60">/month</span>
              </div>
              <ul className="space-y-2 mb-6 flex-1">
                {[
                  "10 OWASP checks",
                  "25 scans/day",
                  "5 tenants",
                  "Share Links",
                  "Trust Center",
                ].map((f) => (
                  <li key={f} className="flex items-center gap-2 text-[13px] text-white/60">
                    <Check size={14} className="text-[#A78BFA] shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => handleUpgrade("starter")}
                className="w-full py-2 rounded-lg bg-[#A78BFA] text-[#0A0A0A] text-sm font-medium hover:bg-[#C4B5FD] transition-colors"
              >
                Upgrade to Starter
              </button>
            </div>
          </Card>
          <Card>
            <div className="flex flex-col h-full">
              <p className="text-[11px] uppercase tracking-[0.2em] text-white/60 mb-2">
                Growth
              </p>
              <div className="flex items-baseline gap-1 mb-4">
                <span className="text-2xl font-semibold text-[#F5F3EF]">$999</span>
                <span className="text-[13px] text-white/60">/month</span>
              </div>
              <ul className="space-y-2 mb-6 flex-1">
                {[
                  "Unlimited scans",
                  "Unlimited tenants",
                  "AI inventory",
                  "Team roles",
                  "SSO",
                ].map((f) => (
                  <li key={f} className="flex items-center gap-2 text-[13px] text-white/60">
                    <Check size={14} className="text-[#A78BFA] shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => handleUpgrade("growth")}
                className="w-full py-2 rounded-lg bg-[#A78BFA] text-[#0A0A0A] text-sm font-medium hover:bg-[#C4B5FD] transition-colors"
              >
                Upgrade to Growth
              </button>
            </div>
          </Card>
        </div>
        {error && <p className="text-[13px] text-red-400">{error}</p>}
      </div>
    );
  }

  return (
    <Card>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-white/60 mb-1">
            Current plan
          </p>
          <p className="text-xl font-semibold text-[#F5F3EF] capitalize">{plan}</p>
        </div>
        <button
          onClick={handleManage}
          className="px-4 py-2 rounded-lg border border-white/[0.08] text-[#F5F3EF] text-sm font-medium hover:bg-white/5 transition-colors"
        >
          Manage subscription
        </button>
      </div>
      {error && <p className="text-[13px] text-red-400 mt-3">{error}</p>}
    </Card>
  );
}