"use client";

import { apiBase } from "../../../lib/auth-client";

import { useState, useEffect } from "react";
import Card from "../../../components/dashboard/Card";

const API = apiBase();

interface Props {
  scanId: string;
  findingIndex: number;
  token: string | null;
}

export const TrustImpactPanel = ({ scanId, findingIndex, token }: Props) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    const findingId = `finding:${scanId}:${findingIndex}`;
    fetch(`${API}/api/trust/graph/impact?finding_id=${encodeURIComponent(findingId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [scanId, findingIndex, token]);

  if (loading) return <div className="text-white/60 text-xs">Loading impact…</div>;
  if (!data) return null;

  const td = data.trust_delta || {};
  const vendors = data.vendor_impacts || [];
  const aiSystems = data.ai_system_impacts || [];

  return (
    <Card className="mt-3">
      <div className="text-sm text-white">
        <div className="mb-2 font-medium">Trust Impact</div>
        <div className="text-white/70 text-xs mb-2">
          Trust Score impact: {td.current_overall ?? 0} → {td.projected_overall ?? 0} ({(td.delta ?? 0) >= 0 ? "+" : ""}{td.delta ?? 0} if fixed)
        </div>
        <div className="text-white/70 text-xs mb-1">
          Affected vendors: {vendors.length === 0 ? "None" : vendors.map((v: any) => `${v.name || v.vendor_id} (risk ${v.previous_risk} → ${v.new_risk})`).join(", ")}
        </div>
        <div className="text-white/70 text-xs">
          Affected AI systems: {aiSystems.length === 0 ? "None" : aiSystems.map((a: any) => `${a.name || a.ai_system_id}${a.permissions_warning ? " (permissions warning)" : ""}`).join(", ")}
        </div>
      </div>
    </Card>
  );
};

export default TrustImpactPanel;