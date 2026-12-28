"use client";

import { useState, useEffect } from "react";
import { api } from "../../../api";

interface GraphNode {
  id: string;
  type: string;
  label: string;
  data?: any;
}

interface GraphEdge {
  source: string;
  target: string;
  type: string;
}

export const GraphCard = () => {
  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [edges, setEdges] = useState<GraphEdge[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);

  useEffect(() => {
    api.get<{ nodes: GraphNode[]; edges: GraphEdge[] }>("/api/trust/graph")
      .then((r) => {
        setNodes(r.nodes || []);
        setEdges(r.edges || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  // Force-less layout: tenant at center, scans in ring, findings on spokes
  const centerX = 200;
  const centerY = 200;
  const scanRadius = 120;
  const findingRadius = 180;

  const tenantNodes = nodes.filter((n) => n.type === "tenant");
  const scanNodes = nodes.filter((n) => n.type === "scan");
  const findingNodes = nodes.filter((n) => n.type === "finding");
  const controlNodes = nodes.filter((n) => n.type === "control");
  const otherNodes = nodes.filter((n) => !["tenant", "scan", "finding", "control"].includes(n.type));

  const nodePos: Record<string, { x: number; y: number }> = {};

  // Tenant at center
  tenantNodes.forEach((n) => {
    nodePos[n.id] = { x: centerX, y: centerY };
  });

  // Scans in ring
  scanNodes.forEach((n, i) => {
    const angle = (2 * Math.PI * i) / scanNodes.length;
    nodePos[n.id] = {
      x: centerX + scanRadius * Math.cos(angle),
      y: centerY + scanRadius * Math.sin(angle),
    };
  });

  // Findings on spokes from their scan
  findingNodes.forEach((n, i) => {
    const edge = edges.find((e) => e.target === n.id && e.type === "scan_to_finding");
    const parentPos = edge ? nodePos[edge.source] : { x: centerX, y: centerY };
    if (!parentPos) return;
    const angle = (2 * Math.PI * i) / findingNodes.length + Math.PI / 4;
    nodePos[n.id] = {
      x: parentPos.x + 40 * Math.cos(angle),
      y: parentPos.y + 40 * Math.sin(angle),
    };
  });

  // Controls on spokes from findings
  controlNodes.forEach((n, i) => {
    const edge = edges.find((e) => e.target === n.id && e.type === "finding_to_control");
    const parentPos = edge ? nodePos[edge.source] : { x: centerX, y: centerY };
    if (!parentPos) return;
    const angle = (2 * Math.PI * i) / controlNodes.length;
    nodePos[n.id] = {
      x: parentPos.x + 30 * Math.cos(angle),
      y: parentPos.y + 30 * Math.sin(angle),
    };
  });

  // Other nodes around the ring
  otherNodes.forEach((n, i) => {
    const angle = (2 * Math.PI * i) / (otherNodes.length || 1);
    nodePos[n.id] = {
      x: centerX + (scanRadius + 60) * Math.cos(angle),
      y: centerY + (scanRadius + 60) * Math.sin(angle),
    };
  });

  const nodeColor = (type: string) => {
    switch (type) {
      case "tenant": return "#A78BFA";
      case "scan": return "#60A5FA";
      case "finding": return "#F87171";
      case "control": return "#34D399";
      case "framework": return "#FBBF24";
      case "questionnaire_answer": return "#F472B6";
      case "compliance_task": return "#FB923C";
      case "trust_event": return "#94A3B8";
      default: return "#9CA3AF";
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#0D0D12] p-6">
        <h3 className="text-lg font-medium mb-4 text-white">Evidence Graph</h3>
        <p className="text-white/60 text-sm">Loading…</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0D0D12] p-6">
      <h3 className="text-lg font-medium mb-4 text-white">Evidence Graph</h3>
      <p className="text-white/60 text-xs mb-4">
        Shows relationships between tenant, scans, findings, questionnaire answers, compliance tasks, and mapped controls. Does not include cloud, code, or vendor data.
      </p>
      <div className="flex gap-4">
        <svg width="400" height="400" className="bg-[#0A0A0A] rounded-lg">
          {edges.map((e, i) => {
            const s = nodePos[e.source];
            const t = nodePos[e.target];
            if (!s || !t) return null;
            return <line key={i} x1={s.x} y1={s.y} x2={t.x} y2={t.y} stroke="#333" strokeWidth="1" />;
          })}
          {nodes.map((n) => {
            const pos = nodePos[n.id];
            if (!pos) return null;
            return (
              <circle
                key={n.id}
                cx={pos.x}
                cy={pos.y}
                r={6}
                fill={nodeColor(n.type)}
                onClick={() => setSelectedNode(n)}
                className="cursor-pointer hover:r-8"
              />
            );
          })}
        </svg>
        {selectedNode && (
          <div className="flex-1 rounded-lg bg-[#0A0A0A] border border-white/10 p-4 text-xs font-mono">
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-white">{selectedNode.type}</span>
              <button onClick={() => setSelectedNode(null)} className="text-white/60 hover:text-white">✕</button>
            </div>
            <div className="text-white/80 mb-2">{selectedNode.label}</div>
            {selectedNode.data && (
              <pre className="text-white/60 whitespace-pre-wrap break-all">
                {JSON.stringify(selectedNode.data, null, 2)}
              </pre>
            )}
          </div>
        )}
      </div>
      <div className="mt-4 flex flex-wrap gap-2 text-xs">
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#A78BFA]" /> Tenant</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#60A5FA]" /> Scan</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#F87171]" /> Finding</span>
        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#34D399]" /> Control</span>
      </div>
    </div>
  );
};