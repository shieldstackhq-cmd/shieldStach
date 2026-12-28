function escPdf(s: string): string {
  return String(s || "").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function buildPassportPdf(tenantName: string, date: string, overallScore: number, breakdown: any, scan: any, compliance: any, aiCount: any, events: any[]): Uint8Array {
  const lines: string[] = [];
  let y = 760;
  const add = (text: string, size = 12, x = 72) => {
    lines.push(`BT /F1 ${size} Tf ${x} ${y} Td (${escPdf(text)}) Tj ET`);
    y -= size + 4;
  };

  add("ShieldX Trust Passport", 20);
  y -= 6;
  add(`Tenant: ${tenantName}`, 14);
  add(`Generated: ${date}`, 12);
  add(`Trust Score: ${overallScore}/100`, 14);
  y -= 6;
  add(`Scan Status: ${scan?.status || "No scan yet"}`, 12);
  y -= 4;
  add(`Critical: ${scan?.finding_counts?.critical || 0}`, 10);
  add(`High: ${scan?.finding_counts?.high || 0}`, 10);
  add(`Medium: ${scan?.finding_counts?.medium || 0}`, 10);
  add(`Low: ${scan?.finding_counts?.low || 0}`, 10);
  y -= 6;
  add("Compliance", 12);
  y -= 2;
  add(`SOC 2: ${compliance?.soc2_pct || 0}%`, 10);
  add(`GDPR: ${compliance?.gdpr_pct || 0}%`, 10);
  add(`HIPAA: ${compliance?.hipaa_pct || 0}%`, 10);
  add(`ISO 27001: ${compliance?.iso27001_pct || 0}%`, 10);
  add(`PCI DSS: ${compliance?.pci_pct || 0}%`, 10);
  add(`NIST: ${compliance?.nist_pct || 0}%`, 10);
  y -= 4;
  add("AI Inventory", 12);
  y -= 2;
  add(`Total AI systems: ${aiCount?.total || 0}`, 10);
  add(`Processing PII: ${aiCount?.pii || 0}`, 10);
  add(`No human review: ${aiCount?.no_human_review || 0}`, 10);
  y -= 6;
  add("Score Breakdown", 12);
  y -= 2;
  add(`Scan score: ${breakdown?.scan || 0}/100 (weight 25%)`, 10);
  add(`Questionnaire score: ${breakdown?.questionnaire || 0}/100 (weight 25%)`, 10);
  add(`Compliance score: ${breakdown?.compliance || 0}/100 (weight 25%)`, 10);
  add(`Remediation score: ${breakdown?.remediation || 0}/100 (weight 25%)`, 10);
  y -= 4;
  add("Top 10 recent trust events", 12);
  y -= 2;
  let count = 0;
  for (const e of events) {
    if (count >= 10) break;
    const txt = String(e.event_type || "").slice(0, 60);
    const when = String(e.created_at || "").slice(0, 19);
    add(`${txt}  ${when}`, 9);
    count++;
  }
  if (count === 0) {
    add("No trust events recorded yet.", 9);
  }
  y -= 4;
  y -= 4;
  add("Disclaimer: The Trust Passport is a printable summary of data ShieldX stores for that tenant. It is not a compliance certificate.", 9);
  add("Notes: Score computed from scans, questionnaire answers, compliance tasks, and AI inventory. No model assessment or security evaluation is performed.", 9);
  add("ShieldX evidence is computed only from data ShieldX has access to.", 9);
  add("No cloud, code, or vendor data is included in this export.", 9);
  add("Coverage percentage reflects completed tasks over total tasks.", 9);
  add("Tasks marked done require evidence URL where applicable.", 9);
  add("ShieldX does not perform audits. Engage a qualified auditor for formal assessment.", 9);
  add("Retain this document for your records.", 9);

  const stream = lines.join("\n");
  const streamBytes = new TextEncoder().encode(stream);
  const length = streamBytes.length;

  const objects: string[] = [];
  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
  objects.push("3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n");
  objects.push("4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
  objects.push(`5 0 obj\n<< /Length ${length} >>\nstream\n${stream}\nendstream\nendobj\n`);

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  let pos = pdf.length;
  for (const obj of objects) {
    offsets.push(pos);
    pdf += obj;
    pos = pdf.length;
  }
  const xrefPos = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}

export { buildPassportPdf };
