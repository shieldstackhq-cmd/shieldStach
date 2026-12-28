"use client";

import { useState, useEffect } from "react";
import { api } from "../../../api";
import type { ComplianceTask } from "../../../types";

export const ComplianceCard = () => {
  const [tasks, setTasks] = useState<ComplianceTask[]>([]);
  const [framework, setFramework] = useState<"soc2" | "gdpr" | "hipaa">("soc2");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get<ComplianceTask[]>(`/api/compliance/tasks`);
        setTasks(res);
        setLoading(false);
      } catch (e) {
        setError("Compliance tasks not available");
        setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 10000);
    return () => clearInterval(interval);
  }, [framework]);

  const handleToggle = async (taskId: string, newStatus: "todo" | "in_progress" | "done") => {
    try {
      await api.post(`/api/compliance/tasks/${taskId}`, { status: newStatus });
      const res = await api.get<ComplianceTask[]>(`/api/compliance/tasks`);
      setTasks(res);
    } catch (e) {
      setError("Failed to update task");
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0D0D12] p-6">
      <h3 className="text-lg font-medium mb-4 text-white">Compliance — {framework.toUpperCase()}</h3>
      {loading && <p className="text-[#A78BFA] text-sm">Loading tasks…</p>}
      {error && <p className="text-[#64748B] text-sm">{error}</p>}

      {tasks.length > 0 && (
        <ul className="space-y-2">
          {tasks.map((t) => (
            <li key={t.id} className="rounded-lg bg-[#0A0A0A] border border-white/10 p-3 flex items-center justify-between gap-2">
              <span className="text-sm text-white/60">{t.task_name}</span>
              <div className="flex gap-1">
                <button
                  onClick={() => handleToggle(t.id, "todo")}
                  className="px-2 py-1 rounded text-xs border border-white/10 text-white/60 hover:text-white"
                >
                  Todo
                </button>
                <button
                  onClick={() => handleToggle(t.id, "in_progress")}
                  className="px-2 py-1 rounded text-xs border border-white/10 text-white/60 hover:text-white"
                >
                  In Progress
                </button>
                <button
                  onClick={() => handleToggle(t.id, "done")}
                  className="px-2 py-1 rounded text-xs border border-green-500/30 text-green-400 hover:text-green-300"
                >
                  Done
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};