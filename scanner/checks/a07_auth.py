"""A07: Identification and Authentication Failures checks."""

from ssrf_guard import is_safe_target


def _is_json_response(body: str) -> bool:
    """Check if response body looks like JSON."""
    stripped = body.strip()
    return stripped.startswith("{") or stripped.startswith("[")


def check_a07_auth(target_url: str, timeout: int = 15) -> dict | None:
    """Check for authentication failures.

    Only tests POST to auth endpoints that return JSON.
    Skips SPA HTML pages to avoid false positives.
    """
    if not is_safe_target(target_url):
        return None

    from http_client import fetch_url

    try:
        findings = []

        login_paths = ["/login", "/signin", "/auth/login", "/api/auth/login"]
        auth_ended = False

        for path in login_paths:
            if auth_ended:
                break
            try:
                status, headers, body = fetch_url(target_url.rstrip("/") + path, timeout)

                # If GET returns 200 with HTML body, this is an SPA page — skip rate-limit test
                if status == 200 and not _is_json_response(body):
                    # This is a SPA shell; don't emit A07 rate-limit finding
                    auth_ended = True
                    break

                # If GET returns 200 with JSON, test rate limiting
                if status == 200 and _is_json_response(body):
                    # Check for rate-limit headers on the GET itself
                    if "x-ratelimit-limit" not in headers and "retry-after" not in headers:
                        # Only flag if this looks like an auth API, not a generic JSON page
                        findings.append({
                            "owasp_category": "A07",
                            "severity": "medium",
                            "endpoint": target_url.rstrip("/") + path,
                            "evidence": "No rate-limit headers on GET auth endpoint",
                            "fix_suggestion": "Implement rate limiting on authentication endpoints",
                        })
                    auth_ended = True
                    break

                # Try POST to auth endpoint — only if we haven't ended already
                if not auth_ended:
                    try:
                        post_status, post_headers, post_body = fetch_url(
                            target_url.rstrip("/") + path,
                            timeout,
                            method="POST",
                            body={"password": "wrong", "username": "testuser"},
                        )

                        # If POST returns HTML (SPA), skip this endpoint
                        if post_status == 200 and not _is_json_response(post_body):
                            continue

                        # If POST returns JSON 401, test rate limiting
                        if post_status == 401 and _is_json_response(post_body):
                            rate_limit_triggered = False
                            for i in range(5):
                                rs, rh, rb = fetch_url(
                                    target_url.rstrip("/") + path,
                                    timeout,
                                    method="POST",
                                    body={"password": f"wrong{i}", "username": "testuser"},
                                )
                                if rs == 429:
                                    rate_limit_triggered = True
                                    break
                                if rs != 401:
                                    break

                            if not rate_limit_triggered:
                                findings.append({
                                    "owasp_category": "A07",
                                    "severity": "medium",
                                    "endpoint": target_url.rstrip("/") + path,
                                    "evidence": "No rate limit detected on POST /login — 6 rapid wrong-password attempts did not trigger 429",
                                    "fix_suggestion": "Implement rate limiting on authentication endpoints",
                                })
                            auth_ended = True
                            break

                        # If POST returns 405 (method not allowed), this endpoint doesn't handle auth
                        if post_status == 405:
                            continue
                    except Exception:
                        continue
            except Exception:
                continue

        if findings:
            sev = "medium" if all(f["severity"] == "medium" for f in findings) else "high"
            return {
                "owasp_category": "A07",
                "severity": sev,
                "endpoint": target_url,
                "evidence": "Automated scan finding",
                "fix_suggestion": "Fix authentication and session management",
            }

    except Exception:
        pass

    return None