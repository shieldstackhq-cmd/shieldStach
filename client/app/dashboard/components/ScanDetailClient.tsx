"use client";

import { apiBase } from "../../../lib/auth-client";

import { useState, useEffect } from "react";
import PageHeader from "../../../components/dashboard/PageHeader";
import { ScanCard } from "./ScanCard";
import { api } from "../../../api";
import Card from "../../../components/dashboard/Card";
import Button from "../../../components/dashboard/Button";
import TrustImpactPanel from "./TrustImpactPanel";
import ScanDiffPanel from "./ScanDiffPanel";
import type { Scan } from "../../../types";

export default function ScanDetailClient({ id }: { id: string }) {
  const [scan, setScan] = useState<Scan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [report, setReport] = useState<{ id: string; response: string } | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);

  useEffect(() => {
    if (!id) return;
    const fetchScan = async () => {
      try {
        const res = await api.get<Scan>(`/api/scans/${id}`);
        setScan(res);
      } catch (e: any) {
        setError(e?.message || "Failed to load scan");
      } finally {
        setLoading(false);
      }
    };
    fetchScan();
  }, [id]);

  if (loading) {
    return (
      <div className="text-white/60 text-sm">Loading scan…</div>
    );
  }

  if (error || !scan) {
    return (
      <div className="space-y-4">
        <PageHeader
          kicker="SECURITY"
          title="Scan Detail"
          subhead="View scan findings and severity."
        />
        <p className="text-white/60 text-sm">
          {error || "Scan not found."}
        </p>
        <a href="/dashboard/scans" className="text-[#A78BFA] hover:text-[#C4BFD] text-sm">
          ← Back to scans
        </a>
      </div>
    );
  }

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);
    setReport(null);
    setCopySuccess(false);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
      const API_BASE = apiBase();
      const res = await fetch(`${API_BASE}/api/reports/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ scan_id: id, report_type: "scan_summary" }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 402 || data?.error === "FREE_LIMIT") {
        setError("AI provider rate-limited. Try again in 30 seconds.");
        return;
      }
      if (res.status === 502 || res.status === 503) {
        setError("AI provider unavailable. Try again later.");
        return;
      }
      if (!res.ok) {
        setError(data?.detail || data?.error || "Failed to generate report");
        return;
      }
      setReport({ id: data.id, response: data.response });
    } catch (e: any) {
      setError(e?.message || "Failed to generate report");
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = () => {
    if (report?.response) {
      navigator.clipboard.writeText(report.response);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    }
  };

  const handleDownload = () => {
    if (report?.response) {
      const blob = new Blob([report.response], { type: "text/plain" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `shieldx-scan-${scan.id}-summary.txt`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  if (generating) {
    return (
      <div className="text-white/60 text-sm">Generating summary…</div>
    );
  }

  if (report) {
    return (
      <div className="space-y-4">
        <PageHeader
          kicker="SECURITY"
          title="Scan Detail"
          subhead={scan.targetUrl}
        />
        <ScanCard scan={scan} />
        <div className="mt-4">
          <ScanDiffPanel scanId={scan.id} />
        </div>
        <Card className="mt-4">
          <h3 className="font-medium text-white text-sm mb-3">AI Summary</h3>
          <pre className="text-white/[0.8] text-sm break-all whitespace-pre-wrap">{report.response}</pre>
          <div className="mt-4 flex gap-2">
            <Button variant="secondary" size="sm" onClick={handleCopy} disabled={copySuccess}>
              {copySuccess ? "Copied!" : "Copy"}
            </Button>
            <Button variant="secondary" size="sm" onClick={handleDownload}>
              Download .txt
            </Button>
          </div>
        </Card>
        <p className="text-white/60 text-xs italic">
          AI-generated summary of the stored scan findings. Review before sharing. Not a penetration test. ShieldX does not certify compliance.
        </p>
        <a href="/dashboard/scans" className="text-[#A78BFA] hover:text-[#C4BFD] text-sm mt-2">
          ← Back to scans
        </a>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        kicker="SECURITY"
        title="Scan Detail"
        subhead={scan?.targetUrl || ""}
      />
      <ScanCard scan={scan} />
      <div className="mt-4">
        <ScanDiffPanel scanId={scan.id} />
      </div>
      <div className="mt-4">
        <Button variant="primary" size="md" onClick={handleGenerate} disabled={generating}>
          {generating ? "Generating…" : "Generate AI summary"}
        </Button>
        {error && <p className="text-white/60 text-sm mt-2">{error}</p>}
      </div>
    </div>
  );
}