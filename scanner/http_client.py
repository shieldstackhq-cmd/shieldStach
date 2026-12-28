"""HTTP helper using urllib.request (stdlib only, works in Pyodide and Cloudflare Python Workers)."""

import urllib.request
import urllib.error


class _NoRedirectHandler(urllib.request.HTTPRedirectHandler):
    def http_error_301(self, req, fp, code, msg, headers):
        return fp
    def http_error_302(self, req, fp, code, msg, headers):
        return fp
    def http_error_303(self, req, fp, code, msg, headers):
        return fp
    def http_error_307(self, req, fp, code, msg, headers):
        return fp
    def http_error_308(self, req, fp, code, msg, headers):
        return fp

_opener = urllib.request.build_opener(_NoRedirectHandler())

# Browser-like User-Agent to avoid Cloudflare bot blocking
USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"


def _fetch_sync(url, timeout=15):
    """Synchronous HTTP fetch. Returns (status_code, headers_dict, body_text)."""
    try:
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        with _opener.open(req, timeout=timeout) as resp:
            body = resp.read().decode("utf-8", errors="replace")
            headers = {k.lower(): v for k, v in resp.headers.items()}
            return resp.status, headers, body
    except urllib.error.HTTPError as e:
        body = ""
        try:
            body = e.read().decode("utf-8", errors="replace")
        except Exception:
            pass
        headers = {k.lower(): v for k, v in (e.headers.items() if e.headers else [])}
        return e.code, headers, body
    except Exception:
        return None, {}, ""


def fetch_url(url, timeout=15):
    """Fetch a URL synchronously."""
    return _fetch_sync(url, timeout)