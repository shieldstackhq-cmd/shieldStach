"use client";

import { apiBase, authFetch } from "../../lib/auth-client";

import { useEffect, useState } from "react";

const API = apiBase();

type PilotStatus = {
  active: boolean;
  plan: string;
  ends_at: string | null;
  days_remaining: number | null;
  used: boolean;
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function PilotBanner({ token }: { token: string }) {
  const [status, setStatus] = useState<PilotStatus | null>(null);

  useEffect(() => {
    if (!token) return;
    authFetch(`${API}/api/pilot/status`, { headers: {} })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: PilotStatus | null) => {
        if (d) setStatus(d);
      })
      .catch(() => {
        // fail-open: banner is optional
      });
  }, [token]);

  if (!status || !status.active) return null;

  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#A78BFA]/30 bg-[#A78BFA]/10 px-4 py-2.5 text-[13px] text-[#FAFAFA]"
    >
      <span>
        Pilot: {status.days_remaining} days remaining of Growth features. Ends{" "}
        {formatDate(status.ends_at)}. Auditor read-only room included.
      </span>
      <a href="/dashboard/billing" className="font-medium text-[#A78BFA] hover:underline">
        Upgrade to keep it →
      </a>
    </div>
  );
}
