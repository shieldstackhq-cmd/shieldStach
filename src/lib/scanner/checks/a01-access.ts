import { isSafeTarget } from "../ssrf-guard";
import { safeFetch } from "../safe-fetch";
import { Finding } from "../owasp-map";

export async function a01_check(targetUrl: string): Promise<Finding[]> {
  // First validate the initial target
  if (!isSafeTarget(targetUrl)) {
    return [{ severity: "high", owasp_category: "A01", endpoint: targetUrl, evidence: "unsafe_target", fix_suggestion: "Use a public URL instead of internal addresses.", confirmed: true }];
  }

  // Detect redirect parameters pointing to internal targets (e.g. httpbin redirect-to)
  try {
    const u = new URL(targetUrl);
    for (const v of u.searchParams.values()) {
      if (/^https?:\/\//i.test(v) && !isSafeTarget(v)) {
        return [{ severity: "high", owasp_category: "A01", endpoint: targetUrl, evidence: "A01 redirect to internal blocked", fix_suggestion: "Disable automatic redirect following and validate each redirect target.", confirmed: true }];
      }
    }
  } catch { /* ignore */ }

  try {
    const res = await safeFetch(targetUrl, {
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return [{ severity: "low", owasp_category: "A01", endpoint: targetUrl, evidence: `http_${res.status}`, fix_suggestion: "Ensure the endpoint returns a 200 status.", confirmed: true }];
    }

    return [];
  } catch (e: any) {
    if (e.message === "unsafe_redirect_target") {
      return [{ severity: "high", owasp_category: "A01", endpoint: targetUrl, evidence: "A01 redirect to internal blocked", fix_suggestion: "Disable automatic redirect following and validate each redirect target.", confirmed: true }];
    }
    return [{ severity: "low", owasp_category: "A01", endpoint: targetUrl, evidence: `fetch_error_${e.message}`, fix_suggestion: "Check network connectivity.", confirmed: true }];
  }
}
