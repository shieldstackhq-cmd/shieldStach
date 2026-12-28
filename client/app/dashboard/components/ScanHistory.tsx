"use client";

import { apiBase } from "../../../lib/auth-client";
import { useState, useEffect } from "react";
import Link from "next/link";

const API_BASE = apiBase();

interface Scan {
  id: string;
  target_url: string;
  status: string;
  findings: any[];
  created_at: string;
}

export default function ScanHistory({ token }: { token: string }) {
  const [scans, setScans] = useState<Scan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    const fetchScans = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/scans`, { headers: { Authorization: `Bearer ${token}` } });
        if (!res.ok) throw new Error("Scans not available");
        const data = await res.json();
        setScans(Array.isArray(data) ? data : []);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchScans();
  }, [token]);

  const filtered = scans.filter((s) => {
    if (statusFilter && s.status !== statusFilter) return false;
    if (severityFilter) {
      const hasSev = s.findings?.some((f: any) => f.severity === severityFilter);
      if (!hasSev) return false;
    }
    return true;
  });

  if (loading) return <div className="text-gray-400">Loading scans...</div>;
  if (error) return <div className="text-[#64748B]">{error}</div>;
  if (scans.length === 0) return <div className="text-gray-500">No scans yet.</div>;

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className="bg-gray-800 text-white px-2 py-1 rounded">
          <option value="">All severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-gray-800 text-white px-2 py-1 rounded">
          <option value="">All statuses</option>
          <option value="complete">Complete</option>
          <option value="partial">Partial</option>
        </select>
      </div>
      <table className="w-full text-sm text-left text-gray-300">
        <thead>
          <tr className="border-b border-gray-700">
            <th className="py-2">Target</th>
            <th className="py-2">Status</th>
            <th className="py-2">Findings</th>
            <th className="py-2">Date</th>
            <th className="py-2">Action</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((s) => (
            <tr key={s.id} className="border-b border-gray-800">
              <td className="py-2">{s.target_url}</td>
              <td className="py-2">{s.status}</td>
              <td className="py-2">{s.findings?.length ?? 0}</td>
              <td className="py-2">{new Date(s.created_at).toLocaleDateString()}</td>
              <td className="py-2">
                <Link
                  href={`/dashboard/scans/detail?id=${s.id}`}
                  className="text-[#A78BFA] hover:text-[#C4B5FD] text-sm"
                >
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}