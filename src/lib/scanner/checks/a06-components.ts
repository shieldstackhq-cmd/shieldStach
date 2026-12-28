import { Finding, getFixSuggestion } from "../owasp-map";

export async function a06_check(targetUrl: string): Promise<Finding[]> {
  const findings: Finding[] = [];
  const probes = [
    "/package.json",
    "/composer.json",
    "/requirements.txt",
    "/vite.config.ts",
    "/webpack.config.js",
    "/.git/config",
    "/Dockerfile",
    "/docker-compose.yml",
  ];

  // Fetch root body once to detect SPA fallback
  let rootBody = "";
  try {
    const rootRes = await fetch(targetUrl, { signal: AbortSignal.timeout(5000) });
    rootBody = await rootRes.text();
  } catch { // fail-open: ignore non-critical failure
    // continue
  }

  for (const probe of probes) {
    try {
      const url = new URL(probe, targetUrl).href;
      const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (res.status === 200) {
        const body = await res.text();
        // SPA fallback: if body matches root body, do NOT flag
        if (body === rootBody) {
          continue;
        }
        // Only flag if body contains config-like content
        const configMarkers = ["name", "version", "dependencies", "scripts", "repository", "main", "module", "exports", "gitdir"]; 
        const hasConfigMarker = configMarkers.some(m => body.includes(m));
        if (hasConfigMarker) {
          findings.push({
            severity: "high",
            owasp_category: "A06",
            endpoint: url,
            evidence: `Public config file accessible: ${probe}`,
            fix_suggestion: getFixSuggestion("A06"),
            confirmed: true,
          });
        }
      }
    } catch { // fail-open: ignore non-critical failure
      // return [] on error per spec
    }
  }
  return findings;
}
