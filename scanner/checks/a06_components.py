"""A06: Vulnerable and Outdated Components checks."""

from ssrf_guard import is_safe_target


def check_a06_components(target_url: str, timeout: int = 15) -> dict | None:
    """Check for vulnerable and outdated components."""
    if not is_safe_target(target_url):
        return None

    from http_client import fetch_url

    try:
        status, headers, body = fetch_url(target_url, timeout)
        if status is None:
            return None

        findings = []

        server_header = headers.get("server", "").lower()
        x_powered_by = headers.get("x-powered-by", "").lower()

        if server_header and any(kw in server_header for kw in ["apache", "nginx", "iis"]):
            findings.append({
                "owasp_category": "A06",
                "severity": "low",
                "endpoint": target_url,
                "evidence": "Automated scan finding",
                "fix_suggestion": "Remove or obscure server version information",
            })

        if x_powered_by:
            findings.append({
                "owasp_category": "A06",
                "severity": "low",
                "endpoint": target_url,
                "evidence": "Automated scan finding",
                "fix_suggestion": "Remove X-Powered-By header",
            })

        body_lower = body.lower()
        if "react" in body_lower or "vue" in body_lower or "angular" in body_lower:
            findings.append({
                "owasp_category": "A06",
                "severity": "low",
                "endpoint": target_url,
                "evidence": "Automated scan finding",
                "fix_suggestion": "Review client-side framework versions for vulnerabilities",
            })

        if findings:
            return {
                "owasp_category": "A06",
                "severity": "low",
                "endpoint": target_url,
                "evidence": "Automated scan finding",
                "fix_suggestion": "Keep components updated and remove version disclosure",
            }
    except Exception:
        pass

    return None