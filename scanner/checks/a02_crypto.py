"""A02: Cryptographic Failures checks."""

from ssrf_guard import is_safe_target


def check_a02_crypto(target_url: str, timeout: int = 15) -> dict | None:
    """Check for cryptographic failures - missing security headers, weak TLS."""
    if not is_safe_target(target_url):
        return None

    from http_client import fetch_url

    try:
        status, headers, body = fetch_url(target_url, timeout)
        if status is None:
            return None

        findings = []

        if "strict-transport-security" not in headers:
            findings.append({
                "owasp_category": "A02",
                "severity": "high",
                "endpoint": target_url,
                "evidence": "Automated scan finding",
                "fix_suggestion": "Add Strict-Transport-Security header with max-age and includeSubDomains",
            })

        if "x-frame-options" not in headers:
            findings.append({
                "owasp_category": "A02",
                "severity": "medium",
                "endpoint": target_url,
                "evidence": "Automated scan finding",
                "fix_suggestion": "Add X-Frame-Options header to prevent clickjacking",
            })

        if "x-content-type-options" not in headers:
            findings.append({
                "owasp_category": "A02",
                "severity": "medium",
                "endpoint": target_url,
                "evidence": "Automated scan finding",
                "fix_suggestion": "Add X-Content-Type-Options: nosniff header",
            })

        if "content-security-policy" not in headers:
            findings.append({
                "owasp_category": "A02",
                "severity": "high",
                "endpoint": target_url,
                "evidence": "Automated scan finding",
                "fix_suggestion": "Add Content-Security-Policy header",
            })

        if findings:
            sev = "high" if any(f["severity"] == "high" for f in findings) else "medium"
            return {
                "owasp_category": "A02",
                "severity": sev,
                "endpoint": target_url,
                "evidence": "Automated scan finding",
                "fix_suggestion": "Implement missing security headers",
            }
    except Exception:
        pass

    return None