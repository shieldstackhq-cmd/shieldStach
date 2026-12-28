"use client";

import { useState } from "react";
import { api } from "../../../api";
import jsPDF from "jspdf";

export const ReportExportButton = () => {
  const [loading, setLoading] = useState(false);

  const exportReport = async (framework: string) => {
    setLoading(true);
    try {
      const report = await api.get<any>(`/api/compliance/report?framework=${framework}`);
      const doc = new jsPDF();
      doc.setFontSize(16);
      doc.text("ShieldX Compliance Report", 20, 20);
      doc.setFontSize(10);
      doc.text(`Framework: ${report.framework}`, 20, 30);
      doc.text(`Tenant: ${report.tenant?.name || report.tenant?.id}`, 20, 36);
      doc.text(`Generated: ${report.generated_at}`, 20, 42);
      doc.text(`Coverage: ${report.coverage_pct}%`, 20, 48);

      let y = 60;
      doc.setFontSize(12);
      doc.text("Controls", 20, y);
      y += 8;
      doc.setFontSize(9);

      for (const c of report.controls || []) {
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
        doc.text(`${c.control_id} - ${c.task_name} [${c.status}]`, 20, y);
        y += 6;
      }

      y += 10;
      doc.setFontSize(8);
      doc.text(report.disclaimer, 20, y);

      doc.save(`shieldx-report-${framework}.pdf`);
    } catch (e) {
      console.error("Export failed:", e);
    }
    setLoading(false);
  };

  return (
    <div className="flex gap-2">
      <button
        onClick={() => exportReport("soc2")}
        disabled={loading}
        className="rounded-full bg-[#F5F3EF] px-4 py-2 text-sm font-medium text-[#0A0A0A] disabled:opacity-50"
      >
        {loading ? "Exporting…" : "Export SOC2 Report (PDF)"}
      </button>
    </div>
  );
};