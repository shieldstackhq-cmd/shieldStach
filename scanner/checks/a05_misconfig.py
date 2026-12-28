"""A05: Security Misconfiguration checks."""

from ssrf_guard import is_safe_target


def check_a05_misconfig(target_url: str, timeout: int = 15) -> dict | None:
    """Check for security misconfiguration - missing headers, verbose errors."""
    if not is_safe_target(target_url):
        return None

    from http_client import fetch_url

    try:
        status, headers, body = fetch_url(target_url, timeout)
        if status is None:
            return None

        findings = []

        required_headers = [
            "x-frame-options",
            "x-content-type-options",
            "referrer-policy",
            "content-security-policy",
        ]

        missing = [h for h in required_headers if h not in headers]
        if missing:
            findings.append({
                "owasp_category": "A05",
                "severity": "medium",
                "endpoint": target_url,
                "evidence": "Automated scan finding",
                "fix_suggestion": f"Add missing security headers: {', '.join(missing)}",
            })

        status2, headers2, body2 = fetch_url(target_url.rstrip("/") + "/nonexistent-path-12345", timeout)
        if status2 is not None:
            body_lower = body2.lower()
            if any(kw in body_lower for kw in ["traceback", "stack trace", "error", "exception", "debug"]):
                findings.append({
                    "owasp_category": "A05",
                    "severity": "medium",
                    "endpoint": target_url,
                    "evidence": "Automated scan finding",
                    "fix_suggestion": "Disable verbose error messages in production",
                })

        for path in ["/.env", "/config.json", "/.git/config", "/package.json"]:
            try:
                s, h, b = fetch_url(target_url.rstrip("/") + path, timeout)
                if s == 200 and len(b) > 0:
                    findings.append({
                        "owasp_category": "A05",
                        "severity": "critical",
                        "endpoint": target_url.rstrip("/") + path,
                        "evidence": "Automated scan finding",
                        "fix_suggestion": f"Block access to {path}",
                    })
            except Exception:
                continue

        if findings:
            sev = "medium" if all(f["severity"] == "medium" for f in findings) else "high"
            return {
                "owasp_category": "A05",
                "severity": sev,
                "endpoint": target_url,
                "evidence": "Automated scan finding",
                "fix_suggestion": "Fix security misconfigurations",
            }
    except Exception:
        pass

    return None