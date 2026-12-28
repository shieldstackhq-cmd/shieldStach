"""SSRF guard for the ShieldX scanner."""

import ipaddress
import socket
from urllib.parse import urlparse

BLOCKED_HOSTNAMES = {"localhost", "127.0.0.1", "0.0.0.0", "::1", "localtest.me", "lvh.me", "vcap.me", "nip.io", "sslip.io", "xip.io"}
BLOCKED_SCHEMES = {"file", "ftp", "gopher", "ldap", "ldaps", "data", "javascript"}


def _canonicalize_ip(host: str) -> str:
    """Canonicalize IPv4-mapped IPv6 addresses (e.g. ::ffff:7f00:1 -> 127.0.0.1)."""
    h = host.strip().lower()
    if h.startswith("[") and h.endswith("]"):
        h = h[1:-1]
    # IPv4-mapped IPv6: ::ffff:a.b.c.d or ::ffff:HHHH:HHHH
    if h.startswith("::ffff:"):
        rest = h[len("::ffff:"):]
        # IPv4 dotted
        if "." in rest:
            return rest
        # hex form
        parts = rest.split(":")
        if len(parts) == 2:
            try:
                hi = int(parts[0], 16)
                lo = int(parts[1], 16)
                num = (hi << 16) | lo
                return f"{(num >> 24) & 255}.{(num >> 16) & 255}.{(num >> 8) & 255}.{num & 255}"
            except ValueError:
                pass
    return h


def _is_blocked_ip(ip_str: str) -> bool:
    """Check if IP string is in blocked ranges after canonicalization."""
    c = _canonicalize_ip(ip_str)
    try:
        ip = ipaddress.ip_address(c)
    except ValueError:
        return False

    # IPv4 checks
    if isinstance(ip, ipaddress.IPv4Address):
        o = ip.packed  # bytes
        # 127.0.0.0/8
        if o[0] == 127:
            return True
        # 10.0.0.0/8
        if o[0] == 10:
            return True
        # 172.16.0.0/12
        if o[0] == 172 and 16 <= o[1] <= 31:
            return True
        # 192.168.0.0/16
        if o[0] == 192 and o[1] == 168:
            return True
        # 169.254.0.0/16
        if o[0] == 169 and o[1] == 254:
            return True
        # 0.0.0.0/8
        if o[0] == 0:
            return True
        # 224.0.0.0/4 multicast
        if 224 <= o[0] <= 239:
            return True
        # 240.0.0.0/4
        if o[0] >= 240:
            return True
        return False

    # IPv6 checks
    if ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_private:
        return True
    # fc00::/7 (unique local)
    if ip.is_private:
        return True
    # fe80::/10 check (link-local; is_private may not catch)
    try:
        if ip.packed[0] & 0xff == 0xfe and (ip.packed[1] & 0xc0) == 0x80:
            return True
    except Exception:
        pass
    return False


def is_safe_target(url: str) -> bool:
    """Validate target_url is safe for scanning.

    Rejects localhost, private IPs, non-http(s) schemes, and invalid URLs.
    Also handles IPv4-mapped IPv6 canonicalization (::ffff:7f00:1 -> 127.0.0.1).
    """
    try:
        parsed = urlparse(url)
    except Exception:
        return False

    scheme = (parsed.scheme or "").lower()
    if scheme not in ("http", "https"):
        return False

    if scheme in BLOCKED_SCHEMES:
        return False

    host = parsed.hostname
    if not host:
        return False

    host_lower = host.lower()

    # Block known blocked hostnames (IPv4/IPv6 literals and DNS rebinding)
    for blocked in BLOCKED_HOSTNAMES:
        if host_lower == blocked or host_lower.endswith("." + blocked):
            return False

    # Canonicalize and block IPv4-mapped and private IPs
    if _is_blocked_ip(host_lower):
        return False

    # Also resolve DNS and check resolved IPs
    try:
        infos = socket.getaddrinfo(host_lower, None)
        for info in infos:
            addr = info[4][0].lower()
            if _is_blocked_ip(addr):
                return False
    except Exception:
        pass

    return True
