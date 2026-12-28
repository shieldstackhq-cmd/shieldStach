"use client";

import { apiBase } from "../../../lib/auth-client";
import { useState, useEffect } from "react";

const API_BASE = apiBase();

const frameworks = ["soc2", "iso27001", "pci", "nist"];

export default function ComplianceCoverageCard({ token }: { token: string }) {
  const [coverage, setCoverage] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCoverage = async () => {
      try {
        const results: Record<string, any> = {};
        for (const fw of frameworks) {
          const res = await fetch(`${API_BASE}/api/compliance/coverage?framework=${fw}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) results[fw] = await res.json();
        }
        setCoverage(results);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchCoverage();
  }, [token]);

  if (loading) return <div className="text-gray-400">Loading coverage...</div>;
  if (error) return <div className="text-[#64748B]">{error}</div>;

  return (
    <div className="space-y-4">
      {frameworks.map((fw) => {
        const cov = coverage[fw];
        const pct = cov?.coverage_pct ?? 0;
        return (
          <div key={fw} className="space-y-1">
            <div className="flex justify-between text-sm text-gray-300">
              <span>{fw.toUpperCase()}</span>
              <span>{pct}%</span>
            </div>
            <div className="w-full bg-gray-700 rounded h-2">
              <div className="bg-purple-500 h-2 rounded" style={{ width: `${pct}%` }} />
            </div>
            {cov && (
              <div className="text-xs text-gray-500">
                {cov.controls_with_evidence}/{cov.total_controls} controls with evidence
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}