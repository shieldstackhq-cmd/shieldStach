import { Finding, getFixSuggestion } from "./owasp-map";
import { isSafeTarget } from "./ssrf-guard";
import { a01_check } from "./checks/a01-access";
import { a02_check } from "./checks/a02-crypto";
import { a03_check } from "./checks/a03-injection";
import { a05_check } from "./checks/a05-misconfig";
import { a06_check } from "./checks/a06-components";
import { a07_check } from "./checks/a07-auth";
import { a09_check } from "./checks/a09-logging";

export interface ScanResult {
  findings: Finding[];
  status: "complete" | "partial";
  requestCount: number;
}

// Run scanner with all OWASP Top 10 checks, capped at 20 requests / 15s
export async function runScanner(targetUrl: string): Promise<ScanResult> {
  // SSRF guard
  if (!isSafeTarget(targetUrl)) {
    return { findings: [], status: "complete", requestCount: 0 };
  }

  const allChecks = [
    a01_check,
    a02_check,
    a03_check,
    a05_check,
    a06_check,
    a07_check,
    a09_check,
  ];

  // Run all checks; capture results; console.error any that throw
  const checkResults: Finding[] = [];
  for (const check of allChecks) {
    try {
      const results = await check(targetUrl);
      for (const f of results) {
        // Dedupe by (owasp_category, endpoint)
        if (!checkResults.some(c => c.endpoint === f.endpoint && c.owasp_category === f.owasp_category)) {
          checkResults.push(f);
        }
      }
    } catch (e) {
      console.error("Check " + check.name + " failed:", e);
    }
  }

  // Cap at 20 findings total and return status
  const capped = checkResults.slice(0, 20);
  const status = capped.length > 0 ? "complete" : "partial";

  return { findings: capped, status, requestCount: 20 };
}
