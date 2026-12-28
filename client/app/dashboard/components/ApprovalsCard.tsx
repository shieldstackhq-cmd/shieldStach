"use client";

import { useState, useEffect } from "react";
import { api } from "../../../api";

interface Approval {
  id: string;
  action_type: string;
  payload: any;
  status: string;
  created_at: string;
}

export const ApprovalsCard = () => {
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get<Approval[]>("/api/approvals?status=pending").then(setApprovals).catch(() => {});
  }, []);

  const approve = async (id: string) => {
    setLoading(true);
    try {
      await api.post(`/api/approvals/${id}/approve`, {});
      setApprovals((prev) => prev.filter((a) => a.id !== id));
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const reject = async (id: string) => {
    setLoading(true);
    try {
      await api.post(`/api/approvals/${id}/reject`, {});
      setApprovals((prev) => prev.filter((a) => a.id !== id));
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0D0D12] p-6">
      <h3 className="text-lg font-medium mb-4 text-white">Pending Approvals</h3>
      {approvals.length === 0 && (
        <p className="text-white/60 text-sm">No pending approvals.</p>
      )}
      <div className="space-y-2">
        {approvals.map((a) => (
          <div key={a.id} className="rounded-lg bg-[#0A0A0A] border border-white/10 p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-white font-medium">{a.action_type}</span>
              <span className="text-xs text-white/60">{new Date(a.created_at).toLocaleString()}</span>
            </div>
            {a.payload && (
              <pre className="text-xs text-white/60 mb-2 whitespace-pre-wrap break-all">
                {JSON.stringify(a.payload, null, 2)}
              </pre>
            )}
            <div className="flex gap-2">
              <button
                onClick={() => approve(a.id)}
                disabled={loading}
                className="rounded-full bg-green-500/15 text-green-400 border border-green-500/30 px-3 py-1 text-xs font-medium disabled:opacity-50"
              >
                Approve
              </button>
              <button
                onClick={() => reject(a.id)}
                disabled={loading}
                className="rounded-full bg-red-500/15 text-red-400 border border-red-500/30 px-3 py-1 text-xs font-medium disabled:opacity-50"
              >
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};