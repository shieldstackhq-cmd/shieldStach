"use client";

import { useState, useEffect } from "react";
import PageHeader from "../../../components/dashboard/PageHeader";
import Card from "../../../components/dashboard/Card";
import EmptyState from "../../../components/dashboard/EmptyState";
import { api } from "../../../api";

interface Action {
  id: string;
  action_type: string;
  title: string;
  description: string;
  reason: string;
  impact_score: number;
  source_type: string;
  source_id: string | null;
  status: string;
}

const colorByScore = (score: number) => {
  if (score >= 90) return "#EF4444";
  if (score >= 70) return "#F97316";
  if (score >= 50) return "#F59E0B";
  return "#64748B";
};

export default function ActionsPage() {
  const [actions, setActions] = useState<Action[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.get<{ actions: Action[] }>("/api/actions");
        setActions(data.actions || []);
      } catch {
        setActions([]);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const dismiss = async (id: string) => {
    try {
      await api.post(`/api/actions/${id}/dismiss`, { reason: "not now" });
      setActions((prev) => prev.filter((a) => a.id !== id));
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="ACTIONS"
        title="All Actions"
        subhead="Ranked by impact. Work through them one at a time."
      />
      {loading && <Card className="animate-pulse"><p className="text-sm text-white/60">Loading…</p></Card>}
      {!loading && actions.length === 0 && (
        <Card>
          <EmptyState
            title="No open actions"
            description="No open actions. Run a scan or add a compliance task."
          />
        </Card>
      )}
      {!loading && actions.length > 0 && (
        <Card>
          <div className="space-y-3">
            {actions.map((a) => (
              <div key={a.id} className="flex items-start gap-3 py-3 border-b border-white/6 last:border-0">
                <span
                  className="inline-flex items-center justify-center rounded-full px-2.5 py-1 text-xs font-bold text-white shrink-0"
                  style={{ backgroundColor: colorByScore(a.impact_score) }}
                >
                  {a.impact_score}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-[#F5F3EF]">{a.title}</p>
                  <p className="text-[12px] text-white/60 mt-0.5">
                    This is the highest-impact thing you can fix right now because {a.reason}.
                  </p>
                </div>
                <button
                  onClick={() => dismiss(a.id)}
                  className="text-xs text-white/60 hover:text-white shrink-0"
                >
                  Dismiss
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}