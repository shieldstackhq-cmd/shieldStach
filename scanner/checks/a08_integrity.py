import urllib.request
import urllib.error
import re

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

def a08_check(target_url):
    findings = []
    
    status, headers, html = _fetch(target_url)
    if not status or status < 200:
        return findings
    
    # Check for missing SRI on cross-origin script and link tags
    script_tags = re.findall(r'<script[^>]*src=["\']([^"\']+)["\'][^>]*>', html, re.IGNORECASE)
    for src in script_tags:
        if src.startswith("http") and not src.startswith(target_url):
            tag_match = re.search(r'<script[^>]*src=["\']' + re.escape(src) + r'["\'][^>]*>', html, re.IGNORECASE)
            if tag_match:
                tag = tag_match.group(0)
                if "integrity" not in tag.lower():
                    findings.append({
                        "severity": "medium",
                        "owasp_category": "A08",
                        "endpoint": src,
                        "evidence": f"Missing Subresource Integrity (SRI) on cross-origin script: {src}",
                        "fix_suggestion": "Add integrity and crossorigin attributes to external script tags.",
                    })
    
    link_tags = re.findall(r'<link[^>]*rel=["\']stylesheet["\'][^>]*href=["\']([^"\']+)["\'][^>]*>', html, re.IGNORECASE)
    for href in link_tags:
        if href.startswith("http") and not href.startswith(target_url):
            tag_match = re.search(r'<link[^>]*href=["\']' + re.escape(href) + r'["\'][^>]*>', html, re.IGNORECASE)
            if tag_match:
                tag = tag_match.group(0)
                if "integrity" not in tag.lower():
                    findings.append({
                        "severity": "medium",
                        "owasp_category": "A08",
                        "endpoint": href,
                        "evidence": f"Missing Subresource Integrity (SRI) on cross-origin stylesheet: {href}",
                        "fix_suggestion": "Add integrity and crossorigin attributes to external stylesheet links.",
                    })
    
    # Check for missing X-Content-Type-Options: nosniff on JSON responses
    json_endpoints = ["/api", "/api/v1", "/api/users", "/api/v1/users"]
    for ep in json_endpoints:
        url = target_url.rstrip('/') + ep
        st, hdrs, body = _fetch(url)
        if st and st >= 200 and st < 300:
            ct = hdrs.get("Content-Type", "")
            if "json" in ct.lower():
                xcto = hdrs.get("X-Content-Type-Options", "")
                if xcto.lower() != "nosniff":
                    findings.append({
                        "severity": "low",
                        "owasp_category": "A08",
                        "endpoint": url,
                        "evidence": f"Missing X-Content-Type-Options: nosniff on JSON response (got: {xcto or 'none'})",
                        "fix_suggestion": "Add X-Content-Type-Options: nosniff header to all responses.",
                    })
                    break
    
    return findings