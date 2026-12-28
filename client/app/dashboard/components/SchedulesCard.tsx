"use client";

import { apiBase, authFetch } from "../../../lib/auth-client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

const API_BASE = apiBase();

interface ScheduleDiff {
  new_count: number;
  fixed_count: number;
  still_open_count: number;
  created_at?: string;
}

interface Schedule {
  id: string;
  target_url: string;
  cron_expr: string;
  enabled: boolean;
  last_run_at: string | null;
  next_run_at: string;
  last_scan_id?: string | null;
  last_diff?: ScheduleDiff | null;
}

export default function SchedulesCard({ token }: { token: string }) {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [newCron, setNewCron] = useState("daily");
  const [runningId, setRunningId] = useState<string | null>(null);

  const fetchSchedules = useCallback(async () => {
    try {
      const res = await authFetch(`${API_BASE}/api/schedules`, { headers: {} });
      if (!res.ok) throw new Error("Schedules not available");
      const data = await res.json();
      setSchedules(Array.isArray(data) ? data : []);
      setError("");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Schedules not available");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    fetchSchedules();
  }, [token, fetchSchedules]);

  const createSchedule = async () => {
    try {
      const res = await authFetch(`${API_BASE}/api/schedules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target_url: newUrl, cron_expr: newCron }),
      });
      if (!res.ok) throw new Error("Failed to create schedule");
      const s = await res.json();
      setSchedules((prev) => [s, ...prev]);
      setNewUrl("");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to create schedule");
    }
  };

  const deleteSchedule = async (id: string) => {
    try {
      await authFetch(`${API_BASE}/api/schedules/${id}`, { method: "DELETE", headers: {} });
      setSchedules((prev) => prev.filter((s) => s.id !== id));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to delete schedule");
    }
  };

  const runNow = async (id: string) => {
    setRunningId(id);
    try {
      const res = await authFetch(`${API_BASE}/api/schedules/${id}/run`, { method: "POST", headers: {} });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Run failed");
      }
      await fetchSchedules();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Run failed");
    } finally {
      setRunningId(null);
    }
  };

  if (loading) return <div className="text-white/60 text-sm">Loading schedules...</div>;
  if (error && schedules.length === 0) return <div className="text-white/60 text-sm">{error}</div>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input
          value={newUrl}
          onChange={(e) => setNewUrl(e.target.value)}
          placeholder="https://example.com"
          className="bg-[#111115] border border-[#27272A] text-white px-3 py-2 rounded-lg flex-1 min-w-[200px] text-sm"
        />
        <select
          value={newCron}
          onChange={(e) => setNewCron(e.target.value)}
          className="bg-[#111115] border border-[#27272A] text-white px-3 py-2 rounded-lg text-sm"
        >
          <option value="hourly">Hourly</option>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
        </select>
        <button onClick={createSchedule} className="bg-[#7C3AED] hover:bg-[#8B5CF6] text-white px-4 py-2 rounded-lg text-sm">
          Add
        </button>
      </div>
      {error && <p className="text-sm text-[#F87171]">{error}</p>}
      {schedules.length === 0 ? (
        <div className="text-white/60 text-sm">No schedules yet.</div>
      ) : (
        <ul className="space-y-2">
          {schedules.map((s) => (
            <li key={s.id} className="flex flex-wrap justify-between items-center gap-3 bg-[#0D0D12] border border-white/10 p-3 rounded-lg">
              <div className="min-w-0">
                <p className="text-sm text-white break-all">{s.target_url} <span className="text-white/50">({s.cron_expr})</span></p>
                {s.last_diff ? (
                  <p className="text-xs text-white/60 mt-1">
                    Last diff: +{s.last_diff.new_count} new, -{s.last_diff.fixed_count} fixed, {s.last_diff.still_open_count} still open
                    {s.last_scan_id && (
                      <>
                        {" · "}
                        <Link href={`/dashboard/scans/detail?id=${encodeURIComponent(s.last_scan_id)}`} className="text-[#A78BFA] hover:underline">
                          View latest diff
                        </Link>
                      </>
                    )}
                  </p>
                ) : (
                  <p className="text-xs text-white/50 mt-1">No scan diff yet.</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => runNow(s.id)}
                  disabled={runningId === s.id}
                  className="text-[#A78BFA] hover:text-white text-xs disabled:opacity-50"
                >
                  {runningId === s.id ? "Running..." : "Run now"}
                </button>
                <button onClick={() => deleteSchedule(s.id)} className="text-white/60 hover:text-white text-xs">
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
