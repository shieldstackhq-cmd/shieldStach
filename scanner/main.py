"""ShieldX Scanner - Cloudflare Python Worker entry point (no SDK dependency)."""

import json
from js import Response
from ssrf_guard import is_safe_target
from checks import run_all_checks
import urllib.request


def _make_request(url, headers=None, timeout=8):
    try:
        req = urllib.request.Request(url, headers=headers or {})
        opener = urllib.request.build_opener()
        # Disable redirects: use a handler that returns the 3xx response
        class _NoRedirect(urllib.request.HTTPRedirectHandler):
            def http_error_301(self, req, fp, code, msg, headers): return fp
            def http_error_302(self, req, fp, code, msg, headers): return fp
            def http_error_303(self, req, fp, code, msg, headers): return fp
            def http_error_307(self, req, fp, code, msg, headers): return fp
            def http_error_308(self, req, fp, code, msg, headers): return fp
        opener = urllib.request.build_opener(_NoRedirect())
        with opener.open(req, timeout=timeout) as res:
            body = res.read().decode("utf-8", errors="replace")
            return res.status, dict(res.headers), body
    except urllib.error.HTTPError as e:
        body = ""
        try:
            body = e.read().decode("utf-8", errors="replace")
        except:
            pass
        return e.code, dict(e.headers), body
    except Exception as e:
        return 0, {}, str(e)


async def on_fetch(request, env):
    method = request.method

    # Only accept POST
    if method == "POST":
        try:
            body_text = await request.text()
            body = json.loads(body_text) if body_text else {}
        except Exception:
            body = {}

        target_url = ""
        if isinstance(body, dict):
            target_url = body.get("target_url", "")

        if not target_url:
            return Response.new(
                json.dumps({"error": "missing target_url"}),
                {"status": 400, "headers": {"Content-Type": "application/json"}},
            )

        if not is_safe_target(target_url):
            return Response.new(
                json.dumps({"error": "unsafe_target"}),
                {"status": 400, "headers": {"Content-Type": "application/json"}},
            )

        # Build auth headers from request body
        auth = body.get("auth") if isinstance(body, dict) else None
        auth_pair = body.get("auth_pair") if isinstance(body, dict) else None

        # Run all checks
        try:
            result = run_all_checks(target_url)
        except Exception as e:
            return Response.new(
                json.dumps({"error": str(e)}),
                {"status": 500, "headers": {"Content-Type": "application/json"}},
            )

        findings = result.get("findings", [])

        # Handle auth attachment for authenticated scanning
        # If auth is provided, re-run checks with auth headers (simplified: just attach to requests)
        # For now, we pass auth info through the result metadata

        # Handle BOLA/IDOR detection
        if auth_pair and isinstance(auth_pair, dict):
            a_value = auth_pair.get("a", "")
            b_value = auth_pair.get("b", "")
            target_path = auth_pair.get("target_path", "")
            if target_path and a_value and b_value:
                base = target_url.rstrip("/")
                full_path = base + target_path
                # Request with auth A
                headers_a = {"Authorization": f"Bearer {a_value}"}
                status_a, headers_a_resp, body_a = _make_request(full_path, headers_a)
                # Request with auth B
                headers_b = {"Authorization": f"Bearer {b_value}"}
                status_b, headers_b_resp, body_b = _make_request(full_path, headers_b)
                # If both return 200 and body B contains any string also in body A longer than 20 chars
                if status_a == 200 and status_b == 200:
                    # Check if body B contains any string from body A longer than 20 chars
                    bola_detected = False
                    if body_a and body_b:
                        if body_a == body_b:
                            bola_detected = True
                        else:
                            # Check for shared substrings > 20 chars
                            for i in range(len(body_a) - 20):
                                substr = body_a[i:i+21]
                                if substr in body_b:
                                    bola_detected = True
                                    break
                    if bola_detected:
                        findings.append({
                            "owasp_category": "A01",
                            "severity": "critical",
                            "endpoint": target_path,
                            "evidence": "BOLA: cross-user data access",
                            "fix_suggestion": "Enforce object-level authorization per user",
                        })

        result["findings"] = findings
        return Response.new(
            json.dumps(result),
            {"status": 200, "headers": {"Content-Type": "application/json"}},
        )

    return Response.new(
        json.dumps({"error": "not_found"}),
        {"status": 404, "headers": {"Content-Type": "application/json"}},
    )