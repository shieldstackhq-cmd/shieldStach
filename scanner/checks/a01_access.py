"""A01: Broken Access Control checks."""

from ssrf_guard import is_safe_target


def check_a01_access_control(target_url: str, timeout: int = 15) -> dict | None:
    """Check for broken access control - exposed admin endpoints."""
    if not is_safe_target(target_url):
        return None

    from http_client import fetch_url

    try:
        admin_paths = ["/admin", "/manage", "/console", "/cp", "/backend"]
        findings = []

        for path in admin_paths:
            status, headers, body = fetch_url(target_url.rstrip("/") + path, timeout)
            if status == 200:
                body_lower = body.lower()
                if any(kw in body_lower for kw in ["admin", "root", "manage", "user management"]):
                    findings.append({
                        "owasp_category": "A01",
                        "severity": "critical",
                        "endpoint": target_url.rstrip("/") + path,
                        "evidence": "Automated scan finding",
                        "fix_suggestion": f"Restrict {path} to authenticated administrators only",
                    })

        if findings:
            return {
                "owasp_category": "A01",
                "severity": "critical",
                "endpoint": target_url,
                "evidence": "Automated scan finding",
                "fix_suggestion": "Implement proper access control on admin endpoints",
            }
    except Exception:
        pass

    return None