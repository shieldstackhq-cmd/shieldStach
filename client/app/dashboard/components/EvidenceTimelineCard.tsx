"use client";

import { apiBase } from "../../../lib/auth-client";

import { useEffect, useState } from "react";

const API = apiBase();

type TrustEvent = {
  id: string;
  event_type: "scan_created" | "finding_added" | "answer_saved" | "task_completed";
  resource_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

const EVENT_LABELS: Record<TrustEvent["event_type"], string> = {
  scan_created: "Scan created",
  finding_added: "Finding added",
  answer_saved: "Answer saved",
  task_completed: "Task completed",
};

export const EvidenceTimelineCard = () => {
  const [events, setEvents] = useState<TrustEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const token = localStorage.getItem("token");
      if (!token) return;
      try {
        const res = await fetch(`${API}/api/trust/events?limit=20`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Could not load events");
        setEvents(await res.json());
      } catch {
        setError("Could not load evidence timeline");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="mb-6 rounded-[22px] border border-white/10 bg-[#14141A] p-6">
      <h3 className="mb-4 text-lg font-medium text-white">Evidence Timeline</h3>
      {loading && <p className="text-sm text-[#A78BFA]">Loading events…</p>}
      {error && <p className="text-sm text-red-400">{error}</p>}
      {!loading && !error && events.length === 0 && (
        <p className="text-sm text-white/60">No trust events yet. Run a scan, save an answer, or complete a task.</p>
      )}
      {events.length > 0 && (
        <ul className="space-y-2">
          {events.map((e) => (
            <li
              key={e.id}
              className="flex flex-col gap-1 rounded-lg border border-white/10 bg-[#0A0A0A] p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <span className="text-sm text-white/80">{EVENT_LABELS[e.event_type] || e.event_type}</span>
                {e.event_type === "finding_added" && e.metadata?.category ? (
                  <span className="ml-2 font-mono text-xs text-[#A78BFA]">
                    {String(e.metadata.category)} · {String(e.metadata.severity || "")}
                  </span>
                ) : null}
                {e.event_type === "scan_created" && typeof e.metadata?.finding_count === "number" ? (
                  <span className="ml-2 text-xs text-white/60">{String(e.metadata.finding_count)} findings</span>
                ) : null}
              </div>
              <span className="shrink-0 font-mono text-xs text-white/60">
                {new Date(e.created_at).toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
