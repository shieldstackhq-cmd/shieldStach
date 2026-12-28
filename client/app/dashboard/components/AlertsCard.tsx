"use client";

import { apiBase } from "../../../lib/auth-client";
import { useState, useEffect } from "react";

const API_BASE = apiBase();

export default function AlertsCard({ token }: { token: string }) {
  const [alerts, setAlerts] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [minSeverity, setMinSeverity] = useState("medium");
  const [type, setType] = useState("email");

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/alerts`, { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) throw new Error("Alerts not available");
        const data = await res.json();
        setAlerts(Array.isArray(data) ? data : []);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    };
    fetchAlerts();
  }, [token]);

  if (loading) return <div className="text-gray-400">Loading alerts...</div>;
  if (error) return <div className="text-[#64748B]">{error}</div>;

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <select value={type} onChange={(e) => setType(e.target.value)} className="bg-gray-800 text-white px-2 py-1 rounded">
          <option value="email">Email</option>
          <option value="slack">Slack</option>
          <option value="webhook">Webhook</option>
        </select>
        <select value={minSeverity} onChange={(e) => setMinSeverity(e.target.value)} className="bg-gray-800 text-white px-2 py-1 rounded">
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="critical">Critical</option>
        </select>
      </div>
      {alerts.length === 0 ? (
        <div className="text-gray-500">No alert channels set up.</div>
      ) : (
        <ul>
          {alerts.map((a) => (
            <li key={String(a.id)} className="flex justify-between items-center bg-gray-800 p-2 rounded">
              <span>{String(a.type)}: min severity {String(a.min_severity)}</span>
              <button className="text-[#64748B] text-sm">Delete</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}