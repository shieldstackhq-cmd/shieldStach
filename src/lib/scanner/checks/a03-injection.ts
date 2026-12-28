import { Finding, getFixSuggestion } from "../owasp-map";

export async function a03_check(targetUrl: string): Promise<Finding[]> {
  const findings: Finding[] = [];

  // Only run injection checks if target has /rest/products/search endpoint
  try {
    const searchRes = await fetch(`${targetUrl}/rest/products/search?q=test`, { signal: AbortSignal.timeout(5000) });
    if (searchRes.status !== 200) {
      // Target doesn't have this endpoint — skip injection checks
      return findings;
    }

    // SQLi canaries: single quote and WAITFOR DELAY
    const sqlCanaries = [
      "' OR 1=1--",
      "'; WAITFOR DELAY '0:0:5'--",
    ];
    // XSS canary
    const xssCanary = "<script>alert(1)</script>";

    // SQLi: test each canary against /rest/products/search?q=
    for (const payload of sqlCanaries) {
      try {
        const url = `${targetUrl}/rest/products/search?q=${encodeURIComponent(payload)}`;
        const res2 = await fetch(url, { signal: AbortSignal.timeout(5000) });
        const body2 = await res2.text();
        // If 500 or SQL error strings reflected, flag as high
        if (res2.status === 500 || body2.includes("SQLITE_ERROR") || body2.includes("syntax error") || body2.includes("unhandled")) {
          findings.push({
            severity: "high",
            owasp_category: "A03",
            endpoint: url,
            evidence: `SQL injection reflected with payload: ${payload}`,
            fix_suggestion: getFixSuggestion("A03"),
            confirmed: true,
          });
        }
        // Time-based: if WAITFOR payload causes >4s delay, flag as high
        if (payload.includes("WAITFOR")) {
          const start = Date.now();
          await fetch(url, { signal: AbortSignal.timeout(5000) });
          const elapsed = Date.now() - start;
          if (elapsed > 4000) {
            findings.push({
              severity: "high",
              owasp_category: "A03",
              endpoint: url,
              evidence: `Time-based SQL injection — response took ${elapsed}ms (>4s detected)`,
              fix_suggestion: getFixSuggestion("A03"),
              confirmed: false,
            });
          }
        }
      } catch { // fail-open: ignore non-critical failure
        // return [] on error per spec
      }
    }

    // XSS: test script tag reflection
    try {
      const url = `${targetUrl}/rest/products/search?q=${encodeURIComponent(xssCanary)}`;
      const res2 = await fetch(url, { signal: AbortSignal.timeout(5000) });
      const body2 = await res2.text();
      if (body2.includes(xssCanary)) {
        findings.push({
          severity: "high",
          owasp_category: "A03",
          endpoint: url,
          evidence: "Reflected XSS payload <script>alert(1)</script> in response body",
          fix_suggestion: getFixSuggestion("A03"),
          confirmed: true,
        });
      }
    } catch { // fail-open: ignore non-critical failure
      // return [] on error per spec
    }
  } catch { // fail-open: ignore non-critical failure
    // return [] on error per spec
  }
  return findings;
}
