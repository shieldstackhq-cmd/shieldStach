import urllib.request
import urllib.error
import time

def _fetch(url, timeout=8):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "ShieldX/1.0"})
        with urllib.request.urlopen(req, timeout=timeout) as res:
            body = res.read().decode("utf-8", errors="replace")
            return res.status, dict(res.headers), body, False
    except urllib.error.HTTPError as e:
        body = ""
        try:
            body = e.read().decode("utf-8", errors="replace")
        except:
            pass
        return e.code, dict(e.headers), body, False
    except Exception as e:
        # Check for timeout
        if "timed out" in str(e).lower() or "timeout" in str(e).lower():
            return None, {}, "", True
        return None, {}, "", False

def a10_check(target_url):
    findings = []
    
    ssrf_params = ["url", "dest", "redirect", "callback", "next", "target", "path", "fetch"]
    ssrf_payload = "https://example.com"
    
    for param in ssrf_params:
        url = target_url.rstrip('/') + f"/?{param}={ssrf_payload}"
        start = time.time()
        status, headers, body, timed_out = _fetch(url, timeout=8)
        elapsed = time.time() - start
        
        if timed_out:
            findings.append({
                "severity": "low",
                "owasp_category": "A10",
                "endpoint": url,
                "evidence": f"SSRF-prone parameter '{param}' caused timeout — possible server-side fetch",
                "fix_suggestion": "Add timeouts and validation for URL parameters.",
            })
            continue
        
        if not status:
            continue
        
        body_lower = body.lower()
        # Check if response body contains "example.com" (reflection)
        if "example.com" in body_lower:
            findings.append({
                "severity": "medium",
                "owasp_category": "A10",
                "endpoint": url,
                "evidence": f"SSRF-prone parameter '{param}' reflected in response body",
                "fix_suggestion": "Validate and sanitize URL parameters. Use allowlist for redirect targets.",
            })
        
        # Check if redirect Location header reflects payload
        location = headers.get("Location", "")
        if ssrf_payload in location or "example.com" in location:
            findings.append({
                "severity": "medium",
                "owasp_category": "A10",
                "endpoint": url,
                "evidence": f"SSRF-prone parameter '{param}' reflected in Location header: {location}",
                "fix_suggestion": "Validate and sanitize redirect targets. Use allowlist.",
            })
        
        # Check for timing-based SSRF (response took > 3s)
        if elapsed > 3:
            findings.append({
                "severity": "low",
                "owasp_category": "A10",
                "endpoint": url,
                "evidence": f"SSRF-prone parameter '{param}' caused delayed response ({elapsed:.1f}s) — possible server-side fetch",
                "fix_suggestion": "Add timeouts and validation for URL parameters.",
            })
    
    return findings