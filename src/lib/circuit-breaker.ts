const failures = new Map<string, number[]>();
const blocked = new Map<string, number>();

const WINDOW_MS = 10 * 60 * 1000;
const BLOCK_MS = 10 * 60 * 1000;
const THRESHOLD = 3;

export function isBlocked(targetUrl: string): { blocked: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const until = blocked.get(targetUrl);
  if (until && until > now) {
    return { blocked: true, retryAfterSeconds: Math.ceil((until - now) / 1000) };
  }
  if (until && until <= now) {
    blocked.delete(targetUrl);
    failures.delete(targetUrl);
  }
  return { blocked: false, retryAfterSeconds: 0 };
}

export function recordFailure(targetUrl: string) {
  const now = Date.now();
  let arr = failures.get(targetUrl) || [];
  arr = arr.filter((t) => now - t < WINDOW_MS);
  arr.push(now);
  failures.set(targetUrl, arr);
  if (arr.length >= THRESHOLD) {
    blocked.set(targetUrl, now + BLOCK_MS);
    failures.delete(targetUrl);
  }
}

export function recordSuccess(targetUrl: string) {
  failures.delete(targetUrl);
}
