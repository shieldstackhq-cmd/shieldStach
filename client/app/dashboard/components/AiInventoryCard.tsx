"use client";

import { apiBase, authFetch } from "../../../lib/auth-client";

import { useState, useEffect } from "react";

const API = apiBase();

interface AiSystem {
  id: string;
  name: string;
  provider: string;
  model?: string;
  use_case?: string;
  data_classes: string[];
  agent_permissions: { resource: string; action: string }[];
  has_human_review: boolean;
  has_output_logging: boolean;
}

export const AiInventoryCard = ({ token }: { token: string }) => {
  const [systems, setSystems] = useState<AiSystem[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [provider, setProvider] = useState("");
  const [model, setModel] = useState("");
  const [useCase, setUseCase] = useState("");
  const [dataClasses, setDataClasses] = useState("");
  const [hasHumanReview, setHasHumanReview] = useState(false);
  const [hasOutputLogging, setHasOutputLogging] = useState(false);
  const [agentResource, setAgentResource] = useState("");
  const [agentAction, setAgentAction] = useState("read");

  const load = async () => {
    try {
      const [sysRes, sumRes] = await Promise.all([
        authFetch(`${API}/api/ai-systems`, { headers: {} }),
        authFetch(`${API}/api/ai-systems/risk-summary`, { headers: {} }),
      ]);
      if (!sysRes.ok) throw new Error("Could not load AI systems");
      setSystems(await sysRes.json());
      if (sumRes.ok) setSummary(await sumRes.json());
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    load();
  }, [token]);

  const addSystem = async () => {
    try {
      const perms = agentResource
        ? [{ resource: agentResource, action: agentAction }]
        : [];
      const classes = dataClasses
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await authFetch(`${API}/api/ai-systems`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          provider,
          model: model || undefined,
          use_case: useCase || undefined,
          data_classes: classes,
          agent_permissions: perms,
          has_human_review: hasHumanReview,
          has_output_logging: hasOutputLogging,
        }),
      });
      if (!res.ok) throw new Error("Failed to add AI system");
      setName("");
      setProvider("");
      setModel("");
      setUseCase("");
      setDataClasses("");
      setHasHumanReview(false);
      setHasOutputLogging(false);
      setAgentResource("");
      setAgentAction("read");
      await load();
    } catch (e: any) {
      setError(e.message);
    }
  };

  const deleteSystem = async (id: string) => {
    try {
      await authFetch(`${API}/api/ai-systems/${id}`, {
        method: "DELETE",
        headers: {},
      });
      await load();
    } catch (e: any) {
      setError(e.message);
    }
  };

  if (loading) return <div className="text-gray-400">Loading AI inventory...</div>;
  if (error) return <div className="text-red-400">{error}</div>;

  return (
    <div className="rounded-[22px] border border-white/10 bg-[#14141A] p-6">
      <h3 className="mb-4 text-lg font-medium text-white">AI Inventory (v1)</h3>
      <p className="mb-4 text-xs text-white/60">
        A structured inventory of AI providers and models your team uses. Not a security assessment of the models.
      </p>

      {summary && (
        <div className="mb-4 rounded-lg bg-[#0A0A0A] border border-white/10 p-3 text-sm">
          <div className="flex flex-wrap gap-3 text-white/70">
            <span>Total: {summary.total_systems}</span>
            <span>PII: {summary.systems_processing_pii}</span>
            <span>No human review: {summary.systems_without_human_review}</span>
            <span>No logging: {summary.systems_without_logging}</span>
            <span>Write perms: {summary.systems_with_write_permissions}</span>
            <span className={`font-bold ${summary.risk_level === "high" ? "text-red-400" : summary.risk_level === "medium" ? "text-amber-400" : "text-green-400"}`}>
              Risk: {summary.risk_level}
            </span>
          </div>
        </div>
      )}

      <div className="mb-4 space-y-2">
        <div className="flex gap-2 flex-wrap">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="bg-gray-800 text-white px-2 py-1 rounded flex-1 min-w-[120px]" />
          <input value={provider} onChange={(e) => setProvider(e.target.value)} placeholder="Provider" className="bg-gray-800 text-white px-2 py-1 rounded flex-1 min-w-[120px]" />
          <input value={model} onChange={(e) => setModel(e.target.value)} placeholder="Model" className="bg-gray-800 text-white px-2 py-1 rounded flex-1 min-w-[120px]" />
        </div>
        <div className="flex gap-2 flex-wrap">
          <input value={useCase} onChange={(e) => setUseCase(e.target.value)} placeholder="Use case" className="bg-gray-800 text-white px-2 py-1 rounded flex-1 min-w-[120px]" />
          <input value={dataClasses} onChange={(e) => setDataClasses(e.target.value)} placeholder="Data classes (comma)" className="bg-gray-800 text-white px-2 py-1 rounded flex-1 min-w-[120px]" />
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          <input value={agentResource} onChange={(e) => setAgentResource(e.target.value)} placeholder="Agent resource" className="bg-gray-800 text-white px-2 py-1 rounded flex-1 min-w-[120px]" />
          <select value={agentAction} onChange={(e) => setAgentAction(e.target.value)} className="bg-gray-800 text-white px-2 py-1 rounded">
            <option value="read">read</option>
            <option value="write">write</option>
            <option value="delete">delete</option>
          </select>
          <label className="flex items-center gap-1 text-sm text-white/70">
            <input type="checkbox" checked={hasHumanReview} onChange={(e) => setHasHumanReview(e.target.checked)} /> Human review
          </label>
          <label className="flex items-center gap-1 text-sm text-white/70">
            <input type="checkbox" checked={hasOutputLogging} onChange={(e) => setHasOutputLogging(e.target.checked)} /> Output logging
          </label>
          <button onClick={addSystem} className="bg-purple-600 text-white px-3 py-1 rounded">Add</button>
        </div>
      </div>

      {systems.length === 0 ? (
        <div className="text-gray-500">No AI systems recorded yet.</div>
      ) : (
        <ul className="space-y-2">
          {systems.map((s) => {
            const isPii = s.data_classes.includes("PII");
            const noReview = !s.has_human_review;
            const hasWrite = s.agent_permissions.some((p) => p.action.toLowerCase() !== "read");
            return (
              <li key={s.id} className="flex justify-between items-start bg-gray-800 p-3 rounded">
                <div>
                  <div className="font-medium text-white">{s.name} <span className="text-white/60 text-sm">({s.provider})</span></div>
                  {s.model && <div className="text-xs text-white/60">Model: {s.model}</div>}
                  {s.use_case && <div className="text-xs text-white/60">Use case: {s.use_case}</div>}
                  <div className="flex flex-wrap gap-1 mt-1">
                    {isPii && <span className="text-[10px] px-2 py-0.5 rounded bg-red-500/20 text-red-400">PII</span>}
                    {noReview && <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-400">No human review</span>}
                    {hasWrite && <span className="text-[10px] px-2 py-0.5 rounded bg-orange-500/20 text-orange-400">Write perms</span>}
                    {!s.has_output_logging && <span className="text-[10px] px-2 py-0.5 rounded bg-gray-500/20 text-gray-400">No logging</span>}
                  </div>
                </div>
                <button onClick={() => deleteSystem(s.id)} className="text-red-400 text-sm">Delete</button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};