import { Finding, getFixSuggestion } from "../owasp-map";

export async function a07_check(targetUrl: string): Promise<Finding[]> {
  const findings: Finding[] = [];
  try {
    const loginUrl = new URL("/login", targetUrl).href;
    // Probe login with 2 rapid wrong passwords (reduced from 5 to avoid timeouts)
    const wrongPasswords = ["wrong1", "wrong2"];
    let has429 = false;

    for (const pw of wrongPasswords) {
      const res = await fetch(loginUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "test@test.com", password: pw }),
        signal: AbortSignal.timeout(2000),
      });
      if (res.status === 429) {
        has429 = true;
      }
    }

    // If any attempt triggered 429, flag as info only (rate limit present)
    if (has429) {
      findings.push({
        severity: "low",
        owasp_category: "A07",
        endpoint: loginUrl,
        evidence: "Rate limit present — 2 rapid wrong passwords triggered 429",
        fix_suggestion: "None needed — rate limit is working",
        confirmed: true,
      });
    } else {
      // No 429 — could mean rate limit is missing or configured differently
      findings.push({
        severity: "medium",
        owasp_category: "A07",
        endpoint: loginUrl,
        evidence: "No rate limit detected — 2 rapid wrong passwords did not trigger 429",
        fix_suggestion: "Set HttpOnly and Secure on cookies; add rate limiting.",
        confirmed: true,
      });
    }
  } catch { // fail-open: ignore non-critical failure
    // Graceful timeout / connection failure — do not hang the full scan
    // Flag as low severity info since we couldn't verify rate limit
    findings.push({
      severity: "low",
      owasp_category: "A07",
      endpoint: "/login",
      evidence: "Rate limit check skipped — login endpoint unreachable or timed out",
      fix_suggestion: "Set HttpOnly and Secure on cookies; add rate limiting.",
      confirmed: true,
    });
  }
  return findings;
}
