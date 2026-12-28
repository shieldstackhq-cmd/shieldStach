"use client";

import { apiBase, authFetch } from "../../../../lib/auth-client";

import { useState, useEffect } from "react";

const API = apiBase();

interface Report {
  id: string;
  report_type: string;
  status: string;
  model?: string;
  provider?: string;
  created_at: string;
}

export default function ReportsSection({ token }: { token: string }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    const fetchReports = async () => {
      try {
        const res = await authFetch(`${API}/api/reports?limit=20`, {
          headers: {},
        });
        if (!res.ok) throw new Error("Reports not available");
        const data = await res.json();
        setReports(Array.isArray(data) ? data : []);
      } catch {
        setReports([]);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, [token]);

  if (loading) return <div className="text-white/60 text-sm">Loading reports…</div>;
  if (reports.length === 0) return null;

  return (
    <div className="mt-6">
      <h3 className="text-white text-sm font-medium mb-3">Reports</h3>
      <ul className="space-y-2">
        {reports.map((r) => (
          <li key={r.id} className="text-white/70 text-sm flex items-center gap-2">
            <span className="text-white/60 text-xs">{new Date(r.created_at).toLocaleDateString()}</span>
            <span>{r.report_type}</span>
            <span className="text-white/60 text-xs">({r.status})</span>
            {r.model && <span className="text-white/60 text-xs">via {r.provider}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}