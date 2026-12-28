import { Finding, getFixSuggestion } from "../owasp-map";

export async function a05_check(targetUrl: string): Promise<Finding[]> {
  const findings: Finding[] = [];
  try {
    const res = await fetch(targetUrl, { signal: AbortSignal.timeout(5000) });
    const headers: any = res.headers;

    // Missing Content-Security-Policy
    const csp = headers.get("content-security-policy");
    if (!csp) {
      findings.push({
        severity: "medium",
        owasp_category: "A05",
        endpoint: targetUrl,
        evidence: "Missing Content-Security-Policy header",
        fix_suggestion: getFixSuggestion("A05"),
        confirmed: true,
      });
    }

    // Missing Strict-Transport-Security
    const hsts = headers.get("strict-transport-security");
    if (!hsts) {
      findings.push({
        severity: "medium",
        owasp_category: "A05",
        endpoint: targetUrl,
        evidence: "Missing Strict-Transport-Security header",
        fix_suggestion: getFixSuggestion("A05"),
        confirmed: true,
      });
    }

    // Missing X-Frame-Options
    const xfo = headers.get("x-frame-options");
    if (!xfo) {
      findings.push({
        severity: "medium",
        owasp_category: "A05",
        endpoint: targetUrl,
        evidence: "Missing X-Frame-Options header",
        fix_suggestion: getFixSuggestion("A05"),
        confirmed: true,
      });
    }

    // Missing X-Content-Type-Options
    const xcto = headers.get("x-content-type-options");
    if (!xcto) {
      findings.push({
        severity: "medium",
        owasp_category: "A05",
        endpoint: targetUrl,
        evidence: "Missing X-Content-Type-Options header",
        fix_suggestion: getFixSuggestion("A05"),
        confirmed: true,
      });
    }

    // Missing Referrer-Policy
    const rp = headers.get("referrer-policy");
    if (!rp) {
      findings.push({
        severity: "medium",
        owasp_category: "A05",
        endpoint: targetUrl,
        evidence: "Missing Referrer-Policy header",
        fix_suggestion: getFixSuggestion("A05"),
        confirmed: true,
      });
    }

    // Missing Permissions-Policy
    const pp = headers.get("permissions-policy");
    if (!pp) {
      findings.push({
        severity: "medium",
        owasp_category: "A05",
        endpoint: targetUrl,
        evidence: "Missing Permissions-Policy header",
        fix_suggestion: getFixSuggestion("A05"),
        confirmed: true,
      });
    }

    // CORS: Access-Control-Allow-Origin: * as high
    const cors = headers.get("access-control-allow-origin");
    if (cors === "*") {
      findings.push({
        severity: "high",
        owasp_category: "A05",
        endpoint: targetUrl,
        evidence: "CORS Access-Control-Allow-Origin: * — overly permissive",
        fix_suggestion: getFixSuggestion("A05"),
        confirmed: true,
      });
    }

    // Missing Cache-Control on auth-looking endpoints as low
    const cacheControl = headers.get("cache-control");
    if (!cacheControl) {
      // Only flag for paths that look like auth endpoints
      const path = new URL(targetUrl).pathname.toLowerCase();
      if (path.includes("/auth") || path.includes("/login") || path.includes("/token")) {
        findings.push({
          severity: "low",
          owasp_category: "A05",
          endpoint: targetUrl,
          evidence: "Missing Cache-Control header on authentication endpoint",
          fix_suggestion: getFixSuggestion("A05"),
          confirmed: true,
        });
      }
    }
  } catch { // fail-open: ignore non-critical failure
    // return [] on error per spec
  }
  return findings;
}
