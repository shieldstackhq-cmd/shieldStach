"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Card from "../../../components/dashboard/Card";
import Button from "../../../components/dashboard/Button";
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

export default function DoThisNextCard() {
  const router = useRouter();
  const [action, setAction] = useState<Action | null>(null);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.get<{ actions: Action[] }>("/api/actions");
        const open = (data.actions || []).filter((a) => a.status === "open");
        if (open.length > 0) {
          setAction(open[0]);
        } else {
          setAction(null);
        }
      } catch {
        setAction(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handlePrimary = () => {
    if (!action) return;
    if (action.action_type === "fix_header") {
      const scanId = action.source_id || "";
      router.push(`/dashboard/scans?focus=${scanId}`);
    } else if (action.action_type === "complete_task") {
      router.push("/dashboard/compliance");
    } else if (action.action_type === "review_questionnaire") {
      router.push("/dashboard/questionnaire");
    } else {
      router.push("/dashboard/actions");
    }
  };

  const handleDismiss = async () => {
    if (!action) return;
    try {
      await api.post(`/api/actions/${action.id}/dismiss`, { reason: "not now" });
      setDismissed(true);
      setAction(null);
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <Card className="animate-pulse">
        <p className="text-sm text-white/60">Loading next action…</p>
      </Card>
    );
  }

  if (dismissed || !action) {
    return (
      <Card>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#64748B] mb-3">
          Do this next
        </p>
        <EmptyState
          title="No open actions"
          description="No open actions. Run a scan or add a compliance task."
        />
      </Card>
    );
  }

  return (
    <Card>
      <div className="flex items-start gap-4">
        <span
          className="inline-flex items-center justify-center rounded-full px-2.5 py-1 text-xs font-bold text-white shrink-0"
          style={{ backgroundColor: colorByScore(action.impact_score) }}
        >
          {action.impact_score}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#64748B] mb-1">
            Do this next
          </p>
          <h3 className="text-base font-medium text-[#F5F3EF] mb-1">
            {action.title}
          </h3>
          <p className="text-[13px] text-white/60 mb-3">
            This is the highest-impact thing you can fix right now because{" "}
            {action.reason}.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handlePrimary}>Fix now</Button>
            <button
              onClick={handleDismiss}
              className="px-3 py-1.5 text-xs text-white/60 hover:text-white transition-colors"
            >
              Dismiss
            </button>
            <a
              href="/dashboard/actions"
              className="ml-auto text-xs text-[#A78BFA] hover:underline"
            >
              See all 20 actions →
            </a>
          </div>
        </div>
      </div>
    </Card>
  );
}