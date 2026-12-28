"""A09: Security Logging and Monitoring Failures checks."""

from ssrf_guard import is_safe_target


def check_a09_logging(target_url: str, timeout: int = 15) -> dict | None:
    """Check for logging and monitoring failures."""
    if not is_safe_target(target_url):
        return None

    from http_client import fetch_url

    try:
        findings = []

        status, headers, body = fetch_url(target_url.rstrip("/") + "/nonexistent-path-12345", timeout)
        if status is not None:
            body_lower = body.lower()
            if any(kw in body_lower for kw in ["error", "exception", "trace"]):
                findings.append({
                    "owasp_category": "A09",
                    "severity": "low",
                    "endpoint": target_url,
                    "evidence": "Automated scan finding",
                    "fix_suggestion": "Ensure errors are logged server-side but not exposed to users",
                })

        status2, headers2, body2 = fetch_url(target_url, timeout)
        if status2 is not None:
            if "x-request-id" not in headers2 and "x-correlation-id" not in headers2:
                findings.append({
                    "owasp_category": "A09",
                    "severity": "low",
                    "endpoint": target_url,
                    "evidence": "Automated scan finding",
                    "fix_suggestion": "Implement request ID tracking for monitoring",
                })

        if findings:
            return {
                "owasp_category": "A09",
                "severity": "low",
                "endpoint": target_url,
                "evidence": "Automated scan finding",
                "fix_suggestion": "Implement proper logging and monitoring",
            }
    except Exception:
        pass

    return None