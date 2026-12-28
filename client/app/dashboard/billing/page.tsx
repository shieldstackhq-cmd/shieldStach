"use client";

import { apiBase, authFetch, getToken } from "../../../lib/auth-client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { initializePaddle } from "@paddle/paddle-js";

const API = apiBase();

type BillingStatus = { plan: string; configured: boolean } | null;
type PilotStatus = {
  active: boolean;
  plan: string;
  ends_at: string | null;
  days_remaining: number | null;
  used: boolean;
};

function formatPilotDate(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function BillingPage() {
  const router = useRouter();
  const [status, setStatus] = useState<BillingStatus>(null);
  const [pilot, setPilot] = useState<PilotStatus | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [upgrading, setUpgrading] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    setStatusError(null);
    const token = getToken();
    if (!token) {
      setStatusError("Session expired. Please log in again.");
      setLoading(false);
      return;
    }
    try {
      const res = await authFetch(`${API}/api/billing/status`, { headers: {} });
      if (res.status === 401) {
        await new Promise(r => setTimeout(r, 500));
        const token2 = getToken();
        if (token2 && token2 !== token) {
          const res2 = await authFetch(`${API}/api/billing/status`, { headers: {} });
          if (res2.ok) {
            const d = await res2.json();
            setStatus({ plan: d?.plan || "free", configured: d?.configured === true });
            setLoading(false);
            return;
          }
        }
        setStatusError("Session expired. Please log in again.");
        setLoading(false);
        return;
      }
      if (!res.ok) {
        setStatusError("Failed to load billing status");
        setLoading(false);
        return;
      }
      const d = await res.json();
      setStatus({ plan: d?.plan || "free", configured: d?.configured === true });
    } catch {
      setStatusError("Failed to load billing status");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    if (!getToken()) return;
    authFetch(`${API}/api/pilot/status`, { headers: {} })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: PilotStatus | null) => {
        if (d) setPilot(d);
      })
      .catch(() => {
        // fail-open: pilot card is optional
      });
  }, []);

  const handleUpgrade = async (plan: string) => {
    setError(null);
    setMsg(null);
    let token = getToken();
    if (!token) {
      router.push("/login");
      return;
    }
    setUpgrading(plan);
    const showError = (detail: string) => {
      setError(detail);
      setMsg(detail);
    };
    try {
      const doCheckout = async (accessToken: string) =>
        fetch(`${API}/api/billing/checkout-session`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ plan }),
        });

      let res = await doCheckout(token);
      if (res.status === 401) {
        const refreshToken = typeof window !== "undefined" ? localStorage.getItem("refresh_token") : null;
        if (refreshToken) {
          const refreshRes = await fetch(`${API}/api/auth/refresh`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refresh_token: refreshToken }),
          });
          if (refreshRes.ok) {
            const refreshed = await refreshRes.json();
            if (refreshed?.token) {
              localStorage.setItem("token", refreshed.token);
              if (refreshed.refresh_token) localStorage.setItem("refresh_token", refreshed.refresh_token);
              token = refreshed.token;
              res = await doCheckout(refreshed.token);
            }
          }
        }
        if (res.status === 401) {
          router.push("/login");
          return;
        }
      }

      const data = await res.json().catch(() => ({}));

      const clientToken = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
      if (data?.transaction_id && clientToken) {
        try {
          const paddle = await initializePaddle({
            environment: process.env.NEXT_PUBLIC_PADDLE_ENV === "live" ? "production" : "sandbox",
            token: clientToken,
          });
          if (paddle) {
            await paddle.Checkout.open({ transactionId: data.transaction_id });
            return;
          }
        } catch (e: any) {
          showError(e?.message || "Paddle checkout failed");
          return;
        }
        showError("Paddle checkout failed");
        return;
      }

      if (!res.ok) {
        const detail =
          typeof data?.detail === "string"
            ? data.detail
            : data?.error || `HTTP ${res.status}`;
        showError(detail);
        return;
      }

      const PADDLE_CHECKOUT_HOSTS = [
        "checkout.paddle.com",
        "sandbox-checkout.paddle.com",
        "buy.paddle.com",
        "sandbox-buy.paddle.com",
        "pay.paddle.io",
      ];
      if (data?.url) {
        let target: URL | null = null;
        try {
          target = new URL(data.url);
        } catch {
          target = null;
        }
        const host = target?.hostname.toLowerCase() || "";
        const isPaddleHosted = PADDLE_CHECKOUT_HOSTS.some(
          (h) => host === h || host.endsWith(`.${h}`)
        );
        if (!target || !isPaddleHosted) {
          showError("Paddle checkout URL missing. Contact founder@shieldstack.dev.");
          return;
        }
        window.location.href = data.url;
        return;
      }
      showError("Paddle checkout URL missing. Contact founder@shieldstack.dev.");
    } catch (e: any) {
      showError(e?.message || "Checkout failed");
    } finally {
      setUpgrading(null);
    }
  };

  const configured = status?.configured === true;
  const plan = status?.plan || "free";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA] mb-2">Account</p>
        <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.02em] text-[#FAFAFA] leading-[1.05] mb-2">Billing</h1>
        {(msg || error) && <p className="text-[12px] text-[#F87171]">{msg || error}</p>}
      </div>

      {/* Current plan */}
      <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-2">Current Plan</p>
        <p className="text-[15px] text-[#FAFAFA] font-medium mb-1 capitalize">
          {loading ? "Loading…" : plan}
        </p>
      </div>

      {!loading && pilot?.active && (
        <div className="rounded-lg border border-[#A78BFA]/30 bg-[#A78BFA]/10 p-5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA] mb-2">Free Pilot</p>
          <p className="text-[14px] leading-relaxed text-[#FAFAFA]">
            Pilot active — ends {formatPilotDate(pilot.ends_at)}. After that, your account downgrades
            to Free. Upgrade to Starter or Growth anytime.
          </p>
        </div>
      )}

      {!loading && pilot && !pilot.active && pilot.used && plan === "free" && (
        <div className="rounded-lg border border-[#27272A] bg-[#111115] p-5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-2">Pilot ended</p>
          <p className="text-[13px] leading-relaxed text-[#A1A1AA]">
            Your pilot ended. You are on Free. Upgrade to Starter or Growth to keep Growth features.
          </p>
        </div>
      )}

      {loading && (
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
          <p className="text-[13px] text-[#A1A1AA]">Loading billing…</p>
        </div>
      )}

      {!loading && statusError && (
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
          <p className="text-[13px] text-[#F87171] mb-3">{statusError}</p>
          <button
            onClick={fetchStatus}
            className="px-4 py-2 rounded-lg bg-[#7C3AED] text-white text-sm font-medium hover:bg-[#8B5CF6] transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !statusError && status?.configured === false && (
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
          <p className="text-[13px] text-[#A1A1AA]">
            Billing is not configured. Contact{" "}
            <a href="mailto:founder@shieldstack.dev" className="text-[#A78BFA] hover:underline">
              founder@shieldstack.dev
            </a>{" "}
            to enable paid plans.
          </p>
          <button
            onClick={fetchStatus}
            className="mt-3 px-4 py-2 rounded-lg bg-[#27272A] text-white text-sm font-medium hover:bg-[#3f3f46] transition-colors"
          >
            Refresh status
          </button>
        </div>
      )}

      {!loading && !statusError && status?.configured === true && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-2">Starter</p>
            <p className="font-mono text-2xl text-[#FAFAFA] mb-4">$299/mo</p>
            <button
              onClick={() => handleUpgrade("starter")}
              disabled={upgrading === "starter" || plan === "starter"}
              className="px-4 py-2 rounded-lg bg-[#7C3AED] text-white text-sm font-medium hover:bg-[#8B5CF6] transition-colors disabled:opacity-60"
            >
              {upgrading === "starter" ? "Opening…" : plan === "starter" ? "Current Plan" : "Upgrade to Starter"}
            </button>
          </div>
          <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-2">Growth</p>
            <p className="font-mono text-2xl text-[#FAFAFA] mb-4">$999/mo</p>
            <button
              onClick={() => handleUpgrade("growth")}
              disabled={upgrading === "growth" || plan === "growth"}
              className="px-4 py-2 rounded-lg bg-[#7C3AED] text-white text-sm font-medium hover:bg-[#8B5CF6] transition-colors disabled:opacity-60"
            >
              {upgrading === "growth" ? "Opening…" : plan === "growth" ? "Current Plan" : "Upgrade to Growth"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}