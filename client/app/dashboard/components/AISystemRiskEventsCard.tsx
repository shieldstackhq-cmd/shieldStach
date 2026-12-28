"use client";

import { apiBase } from "../../../lib/auth-client";

import { useState, useEffect } from "react";
import Card from "../../../components/dashboard/Card";

const API = apiBase();

interface Props {
  token: string | null;
}

export const AISystemRiskEventsCard = ({ token }: Props) => {
  const [events, setEvents] = useState<any[]>([]);

  useEffect(() => {
    if (!token) return;
    fetch(`${API}/api/trust/graph/timeline?limit=50`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setEvents((d || []).filter((e: any) => e.entity_type === "ai_system").slice(0, 10)))
      .catch(() => {});
  }, [token]);

  return (
    <Card>
      <h3 className="text-lg font-medium mb-4 text-white">AI System Risk Events</h3>
      {events.length === 0 ? (
        <p className="text-white/60 text-sm">No AI system risk events yet.</p>
      ) : (
        <ul className="space-y-2">
          {events.map((e) => (
            <li key={e.id} className="text-xs text-white/70 border-b border-white/5 pb-2">
              <div className="text-white/90">{e.event_type}</div>
              <div>ai system: {e.entity_id} · {e.previous_risk} → {e.new_risk}</div>
              <div className="text-white/60">{new Date(e.created_at).toLocaleString()}</div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
};

export default AISystemRiskEventsCard;