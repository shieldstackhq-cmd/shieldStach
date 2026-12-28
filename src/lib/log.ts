const PII_KEYS = ["password", "token", "secret", "value", "key_hash", "authorization"];

function hasPiiKey(fields: any): boolean {
  if (!fields || typeof fields !== "object") return false;
  for (const k of Object.keys(fields)) {
    const lower = k.toLowerCase();
    if (PII_KEYS.some((p) => lower.includes(p))) return true;
  }
  return false;
}

function emit(level: string, event: string, fields: any, requestId?: string) {
  if (hasPiiKey(fields)) {
    throw new Error(`log_rejected_pii_key: ${Object.keys(fields).filter((k) => PII_KEYS.some((p) => k.toLowerCase().includes(p))).join(",")}`);
  }
  const line = JSON.stringify({ ts: new Date().toISOString(), level, event, ...fields, request_id: requestId });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export function logInfo(event: string, fields: Record<string, any> = {}, requestId?: string) {
  emit("info", event, fields, requestId);
}

export function logWarn(event: string, fields: Record<string, any> = {}, requestId?: string) {
  emit("warn", event, fields, requestId);
}

export function logError(event: string, fields: Record<string, any> = {}, requestId?: string) {
  emit("error", event, fields, requestId);
}
