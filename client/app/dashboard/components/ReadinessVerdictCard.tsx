"use client";

import { apiBase, authFetch, getToken } from "../../../lib/auth-client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Card from "./Card";
import Button from "./Button";

interface Finding {
  severity: "critical" | "high" | "medium" | "low";
}

interface QuestionnaireAnswer {
  id: string;
  question_text: string;
  confidence_score: number;
}

interface ComplianceTask {
  id: string;
  task_name: string;
  framework: string;
  status: string;
}

interface TrustEvent {
  id: string;
  event_type: string;
  resource_id: string;
  metadata: any;
  created_at: string;
}

interface VerdictState {
  verdict: "not_ready" | "partially_ready" | "ready";
  missing: string[];
  score: number;
}

export default function ReadinessVerdictCard() {
  const router = useRouter();
  const [state, setState] = useState<VerdictState>({
    verdict: "not_ready",
    missing: [],
    score: 0,
  });

  const [token, setToken] = useState("");
  const [tenantId, setTenantId] = useState("");

  useEffect(() => {
    const t = getToken();
    if (t) setToken(t);
  }, []);

  useEffect(() => {
    if (!token) return;
    authFetch(`${apiBase()}/api/tenants/me`, {
      headers: {},
    })
      .then((r) => r.json())
      .then((d) => setTenantId(d.user.tenantId || ""))
      .catch(() => setTenantId(""));
  }, [token]);

  useEffect(() => {
    if (!tenantId) return;
    async function loadVerdict() {
      try {
        // Get scan findings
        const scansRes = await authFetch(
          `${apiBase()}/api/scans`,
          { headers: {} }
        );
        const scans = scansRes.ok ? await scansRes.json() : [];

        // Get questionnaire answers
        const answersRes = await authFetch(
          `${apiBase()}/api/questionnaire_answers?tenant_id=${tenantId}`,
          { headers: {} }
        );
        const answers = answersRes.ok ? await answersRes.json() : [];

        // Get compliance tasks
        const tasksRes = await authFetch(
          `${apiBase()}/api/compliance_tasks?tenant_id=${tenantId}`,
          { headers: {} }
        );
        const tasks = tasksRes.ok ? await tasksRes.json() : [];

        // Get trust center views
        const viewsRes = await authFetch(
          `${apiBase()}/api/trust/deflects?days=30`,
          { headers: {} }
        );
        const views = viewsRes.ok ? await viewsRes.json() : { trust_center_views: 0, total: 0 };

        // Compute verdict
        let score = 0;
        const missing: string[] = [];

        // 1. Scan findings: 0 critical AND 0 high → +1
        const criticalHigh = (scans.find((s: any) => s.findings)?.findings || []).filter(
          (f: Finding) => f.severity === "critical" || f.severity === "high"
        ).length;
        if (criticalHigh === 0) {
          score += 1;
        } else {
          missing.push("Run your first scan — reduce critical and high findings");
        }

        // 2. Questionnaire: at least 1 approved answer → +1
        if (answers.length >= 1) {
          score += 1;
        } else {
          missing.push("Approve a questionnaire answer");
        }

        // 3. Compliance: SOC 2 coverage >= 50% → +1
        const soc2Tasks = tasks.filter((t: any) => t.framework === "soc2");
        const soc2Done = soc2Tasks.filter((t: any) => t.status === "done").length;
        const soc2Total = soc2Tasks.length;
        if (soc2Total > 0 && (soc2Done / soc2Total) >= 0.5) {
          score += 1;
        } else {
          missing.push("Complete 3 SOC 2 tasks");
        }

        // 4. Trust Center: public_trust = true and at least 1 view in last 30 days → +1
        if (views.trust_center_views >= 1) {
          score += 1;
        } else {
          missing.push("Make your Trust Center public");
        }

        // 5. Trust Score overall >= 70 → +1
        // For now, skip this - will add later when we have the trust score API
        const effectiveScore = Math.min(score, 4); // max without trust score component

        let verdict: "not_ready" | "partially_ready" | "ready";
        if (effectiveScore >= 3) {
          verdict = "ready";
        } else if (effectiveScore >= 1) {
          verdict = "partially_ready";
        } else {
          verdict = "not_ready";
        }

        setState({
          verdict,
          missing,
          score,
        });
      } catch (e) {
        console.error("Load verdict error:", e);
        setState({
          verdict: "not_ready",
          missing: ["Run your first scan", "Approve a questionnaire answer"],
          score: 0,
        });
      }
    }

    loadVerdict();
  }, [token, tenantId]);

  // Map verdict to UI
  const verdictLabels: Record<
    "not_ready" | "partially_ready" | "ready",
    { label: string; color: string }
  > = {
    not_ready: { label: "Not ready", color: "red" },
    partially_ready: { label: "Partially ready", color: "amber" },
    ready: { label: "Ready for a first review", color: "green" },
  };

  const { label, color } = verdictLabels[state.verdict];

  return (
    <Card className="mb-6">
      <div className="px-4 py-4">
        <p className="text-[11px] uppercase tracking-[0.2em] text-white/60 mb-3">Readiness</p>
        <p className={`font-display text-2xl font-bold text-[${color}]`}>
          {label}
        </p>
        {state.missing.length > 0 && (
          <div className="mt-4 text-sm text-white/60">
            <p className="font-medium text-white">What&apos;s missing:</p>
            <ul className="list-disc list-inside space-y-1">
              {state.missing.map((item, i) => (
                <li key={i} className="text-white/80">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
        {state.missing.length === 0 && (
          <p className="mt-3 text-sm text-white/60">
            All key readiness criteria met. Share your Trust Center when ready.
          </p>
        )}
        <div className="mt-4 flex gap-3">
          {state.missing.length > 0 && (
            <Button
              onClick={() => {
                // Navigate to the first missing item
                if (state.missing[0].includes("Run your first scan")) {
                  router.push("/dashboard/scans");
                } else if (state.missing[0].includes("Approve a questionnaire answer")) {
                  router.push("/dashboard/questionnaire");
                } else if (state.missing[0].includes("Complete 3 SOC 2 tasks")) {
                  router.push("/dashboard/compliance");
                } else if (state.missing[0].includes("Make your Trust Center public")) {
                  router.push("/dashboard/trust");
                } else if (state.missing[0].includes("Share your Trust Center")) {
                  router.push("/trust?tenant=");
                }
              }}
              className="flex-1 bg-[#A78BFA] text-[#0A0A0A] px-4 py-2 text-sm font-medium hover:bg-[#C4B5FD] transition-colors"
            >
              Fix the first missing item
            </Button>
          )}
          <Button
            onClick={() => router.push("/trust?tenant=")}
            className="flex-1 text-white/60 px-4 py-2 text-sm font-medium hover:text-white transition-colors"
          >
            View Trust Center
          </Button>
        </div>
      </div>
    </Card>
  );
}