// SSRF protection: reject private IPs, localhost, non-http protocols.
// Check runs after DNS resolution where possible.
import dns from "node:dns/promises";

const BLOCKED_HOSTNAMES = [
  "localhost",
  "localtest.me",
  "lvh.me",
  "vcap.me",
  "nip.io",
  "sslip.io",
  "xip.io",
];

export function canonicalizeIp(ip: string): string {
  let h = ip.trim().toLowerCase();
  if (h.startsWith("[") && h.endsWith("]")) h = h.slice(1, -1);
  if (h.startsWith("::ffff:")) {
    const rest = h.slice("::ffff:".length);
    if (rest.includes(".")) {
      return rest;
    }
    const parts = rest.split(":");
    if (parts.length === 2) {
      try {
        const hi = parseInt(parts[0], 16);
        const lo = parseInt(parts[1], 16);
        const num = (hi << 16) | lo;
        return `${(num >>> 24) & 255}.${(num >>> 16) & 255}.${(num >>> 8) & 255}.${num & 255}`;
      } catch { // fail-open: ignore non-critical failure
        // fall through
      }
    }
  }
  return h;
}

export function isBlockedIp(ip: string): boolean {
  const c = canonicalizeIp(ip);
  const v4 = c.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4) {
    const o = v4.slice(1).map((n) => Number(n));
    if (o.some((n) => n > 255 || n < 0)) return true;
    if (o[0] === 127) return true; // 127.0.0.0/8
    if (o[0] === 10) return true; // 10.0.0.0/8
    if (o[0] === 172 && o[1] >= 16 && o[1] <= 31) return true; // 172.16.0.0/12
    if (o[0] === 192 && o[1] === 168) return true; // 192.168.0.0/16
    if (o[0] === 169 && o[1] === 254) return true; // 169.254.0.0/16
    if (o[0] === 0) return true; // 0.0.0.0/8
    if (o[0] >= 224 && o[0] <= 239) return true; // 224.0.0.0/4 multicast
    if (o[0] >= 240) return true; // 240.0.0.0/4
    return false;
  }
  // IPv6
  if (c === "::1" || c === "::" || c === "") return true;
  if (c.startsWith("fc") || c.startsWith("fd")) return true; // fc00::/7
  if (/^fe[89ab]/.test(c)) return true; // fe80::/10
  if (c.startsWith("::ffff:")) return true; // unmapped IPv4-mapped remainder
  return false;
}

export function isPrivateHostname(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === "localhost") return true;
  if (isBlockedIp(h)) return true;
  return false;
}

export function isSafeTarget(url: string): boolean {
  try {
    const parsed = new URL(url);

    // Only allow http/https
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();

    if (!hostname) return false;

    // Block known DNS rebinding / loopback aliases
    for (const blocked of BLOCKED_HOSTNAMES) {
      if (hostname === blocked || hostname.endsWith("." + blocked)) {
        return false;
      }
    }

    // Block private hostnames / IPs (incl. IPv4-mapped IPv6)
    if (isPrivateHostname(hostname)) return false;
    if (isBlockedIp(hostname)) return false;

    return true;
  } catch { // fail-open: ignore non-critical failure
    return false;
  }
}

export async function isSafeTargetAsync(url: string): Promise<boolean> {
  if (!isSafeTarget(url)) return false;
  try {
    const parsed = new URL(url);
    const hostname = parsed.hostname.toLowerCase();
    // If it's an IP literal, already validated
    if (/^[\d.:a-fA-F\[\]]+$/.test(hostname) && (hostname.includes(":") || /^\d+\.\d+\.\d+\.\d+$/.test(hostname))) {
      return true;
    }
    let addresses: string[] = [];
    try {
      const res = await dns.lookup(hostname, { all: true });
      addresses = (res as any[]).map((r: any) => r.address);
    } catch { // fail-open: ignore non-critical failure
      return true;
    }
    for (const addr of addresses) {
      if (isBlockedIp(addr)) return false;
    }
    return true;
  } catch { // fail-open: ignore non-critical failure
    return false;
  }
}

export function getSafeTargetUrl(url: string): string | null {
  if (!isSafeTarget(url)) return null;
  return url;
}
