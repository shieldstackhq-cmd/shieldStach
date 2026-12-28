/* Python Worker scanner client for ShieldX integration.
   Calls the internal SCANNER service binding via Service-to-Worker invocation.
*/

export interface ScanResult {
  status: "complete" | "partial" | "error";
  findings: ScanFinding[];
  error?: string;
}

export interface ScanFinding {
  owasp_category: string;
  severity: "critical" | "high" | "medium" | "low";
  endpoint: string;
  evidence: string;
  fix_suggestion: string;
}

export async function scan(env: any, targetUrl: string, auth?: any): Promise<ScanResult> {
  // Call the internal SCANNER Worker via the service binding
  try {
    const payload: any = { target_url: targetUrl };
    if (auth?.auth) {
      payload.auth = auth.auth;
    }
    if (auth?.auth_pair) {
      payload.auth_pair = auth.auth_pair;
    }
    const res = await env.SCANNER.fetch(new Request("https://scanner/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }));

    const data = await res.json();

    if (!res.ok) {
      return {
        status: "error",
        findings: [],
        error: data.error || "scanner_unavailable",
      };
    }

    return {
      status: data.status as ScanResult["status"],
      findings: (data.findings as ScanFinding[]) || [],
    };
  } catch (err) {
    console.error("Python scanner unavailable:", err);
    return {
      status: "error",
      findings: [],
      error: "scanner_unavailable",
    };
  }
}