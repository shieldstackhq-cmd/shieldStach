"use client";

import { apiBase } from "../../lib/auth-client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Nav } from "../../components/Nav";
import { Footer } from "../../components/Footer";
import { initializePaddle } from "@paddle/paddle-js";

const API = apiBase();

export default function PricingPage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  useEffect(() => {
    const t = localStorage.getItem("token");
    if (t) setToken(t);
  }, []);

  const handleCheckout = async (plan: "starter" | "growth") => {
    setError("");
    let t = typeof window !== "undefined" ? localStorage.getItem("token") : token;
    if (!t) {
      router.push("/login");
      return;
    }
    setLoadingPlan(plan);
    try {
      const doCheckout = async (accessToken: string) =>
        fetch(`${API}/api/billing/checkout-session`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ plan }),
        });

      let res = await doCheckout(t);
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
              t = refreshed.token;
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
      const url =
        data?.url ||
        data?.checkout_url ||
        data?.data?.url ||
        data?.data?.checkout?.url;
      const transactionId = data?.transaction_id;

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
        } catch (e: any) {
          setError(e?.message || "Paddle checkout failed");
          return;
        }
        setError("Paddle checkout failed");
        return;
      }

      if (!res.ok) {
        const detail =
          typeof data?.detail === "string"
            ? data.detail
            : data?.error || `HTTP ${res.status}`;
        setError(detail);
        return;
      }

      const PADDLE_CHECKOUT_HOSTS = [
        "checkout.paddle.com",
        "sandbox-checkout.paddle.com",
        "buy.paddle.com",
        "sandbox-buy.paddle.com",
        "pay.paddle.io",
      ];
      if (url) {
        let target: URL | null = null;
        try {
          target = new URL(url);
        } catch {
          target = null;
        }
        const host = target?.hostname.toLowerCase() || "";
        const isPaddleHosted = PADDLE_CHECKOUT_HOSTS.some(
          (h) => host === h || host.endsWith(`.${h}`)
        );
        if (!target || !isPaddleHosted) {
          setError("Paddle checkout URL missing. Contact founder@shieldstack.dev.");
          return;
        }
        window.location.href = url;
        return;
      }
      setError("Paddle checkout URL missing. Contact founder@shieldstack.dev.");
    } catch (e: any) {
      setError(e?.message || "Checkout failed");
    } finally {
      setLoadingPlan(null);
    }
  };

  const plans = [
    {
      name: "Free",
      price: "$0",
      period: "",
      features: [
        "When one customer asks for a security review. 1 scan/month. No card.",
      ],
      cta: "Start free",
      plan: "free" as const,
    },
    {
      name: "Starter",
      price: "$299",
      period: "/month",
      features: [
        "When customers ask for SOC 2 / HIPAA / GDPR. 10 OWASP checks, 25 scans/day, 5 tenants, 5 frameworks, Share Links, Trust Center.",
      ],
      cta: "Upgrade to Starter",
      plan: "starter" as const,
    },
    {
      name: "Growth",
      price: "$999",
      period: "/month",
      features: [
        "When customers ask for multiple frameworks or your team shares the work. Unlimited scans, unlimited tenants, all frameworks, team roles, SSO, AI Inventory.",
      ],
      cta: "Upgrade to Growth",
      plan: "growth" as const,
    },
  ];

  // Callout under plans
  const planCallout = (
    <p className="mt-6 text-[13px] text-white/60">
      Framework add-ons: ISO 27001 +$99/mo, HIPAA +$99/mo, PCI +$99/mo, NIST +$99/mo. Add only what your customers ask for.
    </p>
  );

  return (
    <main className="min-h-screen w-full bg-[#0A0A0A]">
      <div className="grid gap-2 p-2">
        <section className="rounded-[30px] bg-[#0D0D12] px-5 pb-8 pt-3 text-white sm:px-8 sm:pb-10">
          <Nav />

          <div className="pt-8">
            <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-[#A78BFA]">
              PRICING
            </p>
            <h1 className="mb-6 font-display text-[clamp(2.4rem,4.5vw,4rem)] leading-[1.0] tracking-[-0.02em]">
              Simple, flat pricing.
            </h1>
            <p className="mb-10 max-w-[46ch] text-[16px] leading-relaxed text-white/60">
              One plan. No per-seat fees. No surprises. Cancel anytime.
Pause for up to 6 months. Downgrade to Free. Your data stays.
            </p>
            <p className="mb-10 max-w-[46ch] text-[16px] leading-relaxed text-white/60">
              <strong>Flexible by design.</strong><br/>Pause your account for up to 6 months. Your data stays. Scans pause. Resume anytime. Downgrade to Free with one click. No sales call. No negotiation. Export all your data as JSON at any time.
            </p>
            <p className="mb-10 max-w-[46ch] text-[16px] leading-relaxed text-white/60">
              <a href="/refunds" className="text-[#A78BFA] hover:text-[#C4B5FD] underline">Refund policy</a>
            </p>
            <p className="mb-10 max-w-[46ch] text-[16px] leading-relaxed text-white/60">
              Your Trust Center is your security page. Share it with every buyer. No more questionnaire back-and-forth.<br/><a href="/trust?tenant=" className="text-[#A78BFA] hover:text-[#C4B5FD] underline" target="_blank">View a sample Trust Center</a>
            </p>

            <div className="mt-10 rounded-[22px] border border-white/10 bg-[#14141A] p-6 sm:p-8 max-w-[600px]">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA] mb-4">Flexible by design.</p>
              <ul className="space-y-3 text-[15px] text-white/80 mb-6">
                <li className="flex items-center gap-3"><span className="h-1.5 w-1.5 rounded-full bg-[#A78BFA]" /> Pause your account for up to 6 months. Your data stays. Scans pause. Resume anytime.</li>
                <li className="flex items-center gap-3"><span className="h-1.5 w-1.5 rounded-full bg-[#A78BFA]" /> Downgrade to Free with one click. No sales call. No negotiation.</li>
                <li className="flex items-center gap-3"><span className="h-1.5 w-1.5 rounded-full bg-[#A78BFA]" /> Export all your data as JSON at any time.</li>
              </ul>
              <p className="text-[14px] text-white/60 mb-4">Most compliance platforms lock you into annual contracts and tell you pause is not possible. ShieldX does not.</p>
              {planCallout}
              <div className="flex gap-4">
                <a href="/refunds" className="text-[#A78BFA] hover:text-[#C4B5FD] underline text-sm">Refund policy</a>
                <a href="/dashboard/billing" className="text-[#A78BFA] hover:text-[#C4B5FD] underline text-sm">Billing</a>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {plans.map((p) => (
                <div
                  key={p.name}
                  className="rounded-[22px] border border-white/10 bg-[#14141A] p-6 sm:p-8 flex flex-col"
                >
                  <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-white/60">
                    {p.name}
                  </p>
                  <div className="mb-8 flex items-baseline gap-2">
                    <span className="font-display text-5xl font-medium text-[#A78BFA]">
                      {p.price}
                    </span>
                    {p.period && <span className="text-white/60">{p.period}</span>}
                  </div>
                  <ul className="mb-8 space-y-3 text-[15px] text-white/80 flex-1">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-center gap-3">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#A78BFA]" /> {f}
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={() => {
                      if (p.plan === "free") {
                        router.push("/signup");
                      } else {
                        handleCheckout(p.plan);
                      }
                    }}
                    disabled={loadingPlan === p.plan}
                    className="rounded-full bg-[#A78BFA] text-[#0A0A0A] px-6 py-3 font-medium hover:bg-[#C4B5FD] transition-colors disabled:opacity-60"
                  >
                    {loadingPlan === p.plan ? "Loading…" : p.cta}
                  </button>
                </div>
              ))}
            </div>

            {error && (
              <p className="mt-6 text-[13px] text-red-400">
                {error}{" "}
                <a
                  href="mailto:founder@shieldstack.dev"
                  className="text-[#A78BFA] hover:text-[#C4B5FD] underline"
                >
                  Contact founder@shieldstack.dev
                </a>
              </p>
            )}
          </div>
        </section>
      </div>
      <Footer />
    </main>
  );
}