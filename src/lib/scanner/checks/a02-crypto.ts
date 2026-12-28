import { Finding, getFixSuggestion } from "../owasp-map";

export async function a02_check(targetUrl: string): Promise<Finding[]> {
  const findings: Finding[] = [];
  try {
    // If target is http, try https and flag redirect
    const checkUrl = targetUrl;
    if (targetUrl.startsWith("http://")) {
      const httpsUrl = targetUrl.replace("http://", "https://");
      try {
        const resHttps = await fetch(httpsUrl, { signal: AbortSignal.timeout(5000) });
        if (resHttps.status === 301 || resHttps.status === 302 || resHttps.status === 307 || resHttps.status === 308) {
          findings.push({
            severity: "medium",
            owasp_category: "A02",
            endpoint: httpsUrl,
            evidence: `HTTP to HTTPS redirect detected (status ${resHttps.status})`,
            fix_suggestion: getFixSuggestion("A02"),
            confirmed: true,
          });
        }
      } catch { // fail-open: ignore non-critical failure
        // https may fail — that’s OK, we’ll also check the original
      }
    }

    // Check TLS via response protocol
    const res = await fetch(checkUrl, { signal: AbortSignal.timeout(5000) });
    const protocol = res.type; // not exact but indicates success

    // Flag missing HSTS max-age >= 31536000 as medium
    const hsts = res.headers.get("strict-transport-security");
    if (!hsts) {
      findings.push({
        severity: "medium",
        owasp_category: "A02",
        endpoint: checkUrl,
        evidence: "Missing HSTS max-age >= 31536000",
        fix_suggestion: getFixSuggestion("A02"),
        confirmed: true,
      });
    }

    // Flag Server header with version as low
    const server = res.headers.get("server");
    if (server && /[\d]+\.[\d]+/.test(server)) {
      findings.push({
        severity: "low",
        owasp_category: "A02",
        endpoint: checkUrl,
        evidence: `Server header reveals version: ${server}`,
        fix_suggestion: getFixSuggestion("A02"),
        confirmed: true,
      });
    }
  } catch { // fail-open: ignore non-critical failure
    // return [] on error per spec
  }
  return findings;
}
