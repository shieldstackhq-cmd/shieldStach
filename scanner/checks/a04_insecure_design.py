import urllib.request
import urllib.error
import socket

def _fetch(url, timeout=5):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "ShieldX/1.0"})
        with urllib.request.urlopen(req, timeout=timeout) as res:
            body = res.read().decode("utf-8", errors="replace")
            return res.status, dict(res.headers), body
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), ""
    except Exception:
        return None, {}, ""

def a04_check(target_url):
    findings = []
    
    # Probe for public API documentation endpoints
    api_docs_paths = ["/swagger", "/swagger.json", "/api-docs", "/openapi.json",
                      "/.well-known/openapi.json", "/docs", "/api/docs", "/graphql"]
    
    for path in api_docs_paths:
        url = target_url.rstrip('/') + path
        status, headers, body = _fetch(url)
        if status == 200:
            body_lower = body.lower()
            if any(marker in body_lower for marker in ["openapi", "swagger", "graphql", "introspection"]):
                auth_required = "www-authenticate" in {k.lower() for k in headers}
                if not auth_required:
                    findings.append({
                        "severity": "medium",
                        "owasp_category": "A04",
                        "endpoint": url,
                        "evidence": f"Public API documentation exposed at {path} without authentication",
                        "fix_suggestion": "Restrict API documentation to authenticated users or internal networks.",
                    })
    
    # Check for debug flags in cookies or headers
    status, headers, body = _fetch(target_url)
    if status and status > 0:
        for h in headers:
            if "debug" in h.lower() or "trace" in h.lower():
                findings.append({
                    "severity": "low",
                    "owasp_category": "A04",
                    "endpoint": target_url,
                    "evidence": f"Debug header detected: {h}",
                    "fix_suggestion": "Remove debug headers from production responses.",
                })
        cookie = headers.get("Set-Cookie", "")
        if "debug" in cookie.lower() or "trace" in cookie.lower():
            findings.append({
                "severity": "low",
                "owasp_category": "A04",
                "endpoint": target_url,
                "evidence": "Debug cookie detected in Set-Cookie header",
                "fix_suggestion": "Remove debug flags from production responses.",
            })
    
    return findings