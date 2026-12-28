// Rate limiter middleware for auth endpoints.
// Uses Cloudflare native Rate Limiting binding when available (AUTH_RATE_LIMITER).
// Fixed key so every request shares the same counter.

export const rateLimiter = async (c: any, next: () => Promise<void>) => {
  const limiter = c.env?.AUTH_RATE_LIMITER;
  if (!limiter) {
    await next();
    return;
  }
  const { success } = await limiter.limit({ key: "auth:login:global" });
  if (!success) {
    return c.json({ error: "rate_limited", retry_after: 60 }, 429, { "Retry-After": "60" });
  }
  await next();
};