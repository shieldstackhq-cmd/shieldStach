import { Finding, getFixSuggestion } from "../owasp-map";

export async function a09_check(targetUrl: string): Promise<Finding[]> {
  const findings: Finding[] = [];
  const healthPaths = ["/health", "/status", "/version", "/.well-known/security.txt"];

  for (const path of healthPaths) {
    try {
      const url = new URL(path, targetUrl).href;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.status === 200) {
        // /version 200 as medium
        if (path.includes("/version")) {
          findings.push({
            severity: "medium",
            owasp_category: "A09",
            endpoint: url,
            evidence: "Version endpoint accessible — disclose version information",
            fix_suggestion: getFixSuggestion("A09"),
            confirmed: true,
          });
        } else {
          // /.well-known/security.txt missing as low
          if (path.includes(".well-known/security.txt") || !path.includes(".well-known")) {
            // Check if .well-known/security.txt exists
            const scRes = await fetch("/.well-known/security.txt", {
              signal: AbortSignal.timeout(5000),
            });
            if (scRes.status !== 200) {
              findings.push({
                severity: "low",
                owasp_category: "A09",
                endpoint: url,
                evidence: "Missing /.well-known/security.txt",
                fix_suggestion: getFixSuggestion("A09"),
                confirmed: true,
              });
            }
          }
        }
      }
    } catch { // fail-open: ignore non-critical failure
      // return [] on error per spec
    }
  }
  return findings;
}
