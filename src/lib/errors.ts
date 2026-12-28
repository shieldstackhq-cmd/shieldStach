// Shared error response helpers.
// Error bodies are always { error: "<snake_case>", code: <http_status> }.

export function err(c: any, status: number, code: string, extra: Record<string, unknown> = {}) {
  return c.json({ error: code, code: status, ...extra }, status);
}

export function internal(c: any, e: unknown) {
  console.error("internal_error", e);
  return c.json({ error: "internal_error", code: 500 }, 500);
}
