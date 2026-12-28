"""A03: Injection checks."""

from ssrf_guard import is_safe_target


def check_a03_injection(target_url: str, timeout: int = 15) -> dict | None:
    """Check for injection vulnerabilities - SQLi, XSS, etc."""
    if not is_safe_target(target_url):
        return None

    from http_client import fetch_url

    try:
        test_paths = [
            "/rest/products/search?q=' OR 1=1 --",
            "/search?q=<script>alert(1)</script>",
            "/api/users?id=1 OR 1=1",
        ]

        for path in test_paths:
            try:
                status, headers, body = fetch_url(target_url.rstrip("/") + path, timeout)
                if status is None:
                    continue
                body_lower = body.lower()
                if any(kw in body_lower for kw in ["sql", "syntax error", "mysql", "postgres", "sqlite", "ora-"]):
                    return {
                        "owasp_category": "A03",
                        "severity": "high",
                        "endpoint": target_url.rstrip("/") + path,
                        "evidence": "Automated scan finding",
                        "fix_suggestion": "Use parameterized queries and output encoding",
                    }
                if "<script>alert(1)</script>" in body:
                    return {
                        "owasp_category": "A03",
                        "severity": "high",
                        "endpoint": target_url.rstrip("/") + path,
                        "evidence": "Automated scan finding",
                        "fix_suggestion": "Implement proper output encoding and CSP",
                    }
            except Exception:
                continue

        status, headers, body = fetch_url(target_url.rstrip("/") + "/search?q=test", timeout)
        if status is not None and "test" in body:
            return {
                "owasp_category": "A03",
                "severity": "medium",
                "endpoint": target_url,
                "evidence": "Automated scan finding",
                "fix_suggestion": "Review reflected parameters for XSS potential",
            }
    except Exception:
        pass

    return None