"use client";

import { useState, useEffect } from "react";
import Card from "../../../components/dashboard/Card";

import { apiBase, getToken, authFetch } from "../../../lib/auth-client";
const API = apiBase();

export default function PlanFlexibilityCard() {
  const [plan, setPlan] = useState("free");
  const [pausedUntil, setPausedUntil] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [pauseMonths, setPauseMonths] = useState(1);
  const [pausing, setPausing] = useState(false);
  const [downgrading, setDowngrading] = useState(false);
  const [downgradeMsg, setDowngradeMsg] = useState("");

  const loadTenant = async () => {
    const t = typeof window !== "undefined" ? getToken() : null;
    if (!t) return;
    try {
      const res = await authFetch(`${API}/api/tenants/me`, {
        headers: {},
      });
      if (!res.ok) throw new Error("Could not load tenant");
      const data = await res.json();
      setPlan(data.plan || "free");
      setPausedUntil(data.paused_until || null);
    } catch (e: any) {
      setError(e?.message || "Failed to load");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTenant();
  }, []);

  const handlePause = async () => {
    setPausing(true);
    setError("");
    try {
      const t = getToken();
      const res = await authFetch(`${API}/api/tenants/pause`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ months: pauseMonths }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Pause failed");
        return;
      }
      setPausedUntil(data.paused_until);
      setShowPauseModal(false);
    } catch (e: any) {
      setError(e?.message || "Pause failed");
    } finally {
      setPausing(false);
    }
  };

  const handleResume = async () => {
    try {
      const t = getToken();
      const res = await authFetch(`${API}/api/tenants/pause`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ months: 0 }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Resume failed");
        return;
      }
      setPausedUntil(null);
    } catch (e: any) {
      setError(e?.message || "Resume failed");
    }
  };

  const handleDowngrade = async () => {
    setDowngrading(true);
    setError("");
    try {
      const t = getToken();
      const res = await authFetch(`${API}/api/tenants/downgrade`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ plan: "free" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Downgrade failed");
        return;
      }
      setPlan("free");
      setDowngradeMsg("You are on Free. Upgrade anytime.");
    } catch (e: any) {
      setError(e?.message || "Downgrade failed");
    } finally {
      setDowngrading(false);
    }
  };

  if (loading) {
    return (
      <Card className="animate-pulse">
        <p className="text-sm text-white/60">Loading plan flexibility…</p>
      </Card>
    );
  }

  return (
    <Card>
      <h3 className="text-lg font-medium text-white mb-4">Plan flexibility</h3>
      <div className="mb-3">
        <span className="text-[11px] uppercase tracking-[0.2em] text-white/60">
          Current plan:{" "}
        </span>
        <span className="text-sm text-[#F5F3EF] capitalize">{plan}</span>
      </div>

      {pausedUntil && (
        <div className="mb-4 text-sm text-white/60">
          Account paused until {new Date(pausedUntil).toLocaleDateString()}.{" "}
          <button
            onClick={handleResume}
            className="text-[#A78BFA] hover:text-[#C4B5FD] underline"
          >
            Resume
          </button>
        </div>
      )}

      {downgradeMsg && (
        <div className="mb-4 text-sm text-white/60">{downgradeMsg}</div>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setShowPauseModal(true)}
          className="px-4 py-2 rounded-lg border border-white/[0.08] text-[#F5F3EF] text-sm font-medium hover:bg-white/5 transition-colors"
        >
          Pause account
        </button>
        <button
          onClick={handleDowngrade}
          disabled={downgrading}
          className="px-4 py-2 rounded-lg border border-white/[0.08] text-[#F5F3EF] text-sm font-medium hover:bg-white/5 transition-colors disabled:opacity-60"
        >
          {downgrading ? "Downgrading…" : "Downgrade to Free"}
        </button>
      </div>

      {error && <p className="text-[13px] text-red-400 mt-3">{error}</p>}

      {showPauseModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="rounded-2xl bg-[#0D0D12] border border-white/20 p-6 max-w-md w-full">
            <h3 className="text-xl font-medium mb-4 text-white">Pause account</h3>
            <p className="text-sm text-white/60 mb-4">
              Pause for [1 month / 3 months / 6 months]. Your data stays. Scans are blocked during pause. Resume anytime.
            </p>
            <div className="flex gap-2 mb-4">
              {[1, 3, 6].map((m) => (
                <button
                  key={m}
                  onClick={() => setPauseMonths(m)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    pauseMonths === m
                      ? "bg-[#A78BFA] text-[#0A0A0A]"
                      : "border border-white/[0.08] text-white/60 hover:text-white"
                  }`}
                >
                  {m} month{m > 1 ? "s" : ""}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowPauseModal(false)}
                className="text-white/60 hover:text-white text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handlePause}
                disabled={pausing}
                className="px-4 py-2 rounded-lg bg-[#A78BFA] text-[#0A0A0A] text-sm font-medium hover:bg-[#C4B5FD] transition-colors disabled:opacity-60"
              >
                {pausing ? "Pausing…" : "Pause"}
              </button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}