// Shared auth schemas, token helpers, MFA helpers, and email sender.
import { z } from "zod";
import type { Bindings } from "../../lib/types";

export type JwtPayloadLite = { mfa_pending?: boolean; refresh?: boolean; userId: string; tenantId: string; role: string };

export const signupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  tenant_name: z.string().min(1),
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/).optional(),
}).strict();

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  turnstile_token: z.string().optional(),
}).strict();

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
}).strict();

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  new_password: z.string().min(8),
}).strict();

export const mfaVerifySetupSchema = z.object({
  code: z.string().min(6).max(8),
}).strict();

export const mfaDisableSchema = z.object({
  code: z.string().min(6).max(8),
  password: z.string().min(1),
}).strict();

export const mfaVerifyLoginSchema = z.object({
  mfa_token: z.string().min(1),
  code: z.string().min(6).max(8),
}).strict();

export const mfaRecoverSchema = z.object({
  mfa_token: z.string().min(1),
  recovery_code: z.string().min(1),
}).strict();

export const mfaRegenerateSchema = z.object({
  code: z.string().min(6).max(8),
}).strict();

export const refreshSchema = z.object({
  refresh_token: z.string().min(1),
}).strict();

export const changePasswordSchema = z.object({
  current_password: z.string().min(1),
  new_password: z.string().min(8),
  current_refresh_token: z.string().optional(),
}).strict();

export const changeEmailSchema = z.object({
  new_email: z.string().email(),
  password: z.string().min(1),
}).strict();

export const acceptInviteSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8),
}).strict();

export const sha256 = async (input: string): Promise<string> => {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
};

export const generateToken = (): string => {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
};

export const generateBase32Secret = (bytes: Uint8Array): string => {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let result = "";
  let bits = 0;
  let value = 0;
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      result += alphabet[(value >> bits) & 31];
    }
  }
  if (bits > 0) {
    value <<= (5 - bits);
    result += alphabet[value & 31];
  }
  return result;
};

export const encryptSecret = async (secret: string, key: CryptoKey): Promise<{ enc: string; iv: string }> => {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const enc = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(secret)
  );
  return {
    enc: Array.from(new Uint8Array(enc)).map(b => b.toString(16).padStart(2, "0")).join(""),
    iv: Array.from(iv).map(b => b.toString(16).padStart(2, "0")).join(""),
  };
};

export const decryptSecret = async (encHex: string, ivHex: string, key: CryptoKey): Promise<string> => {
  const encBuf = encHex.match(/.{2}/g)!.map(b => parseInt(b, 16));
  const enc = new Uint8Array(encBuf);
  const ivBuf = ivHex.match(/.{2}/g)!.map(b => parseInt(b, 16));
  const iv = new Uint8Array(ivBuf);
  const dec = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, enc);
  return new TextDecoder().decode(dec);
};

export const getMfaKey = async (env: Bindings): Promise<CryptoKey> => {
  const keySource = env.MFA_KEY || env.SCAN_CRED_KEY || "default-mfa-key";
  const raw = new TextEncoder().encode(keySource.padEnd(32, "0").slice(0, 32));
  return await crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
};

export const totpVerify = (secret: string, code: string, window = 1): boolean => {
  // RFC 6238 TOTP with SHA-1, 30s step
  const step = 30;
  const now = Math.floor(Date.now() / 1000);
  const base32Decode = (s: string): Uint8Array => {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    let bits = 0;
    let value = 0;
    const result: number[] = [];
    for (const char of s.toUpperCase()) {
      const idx = alphabet.indexOf(char);
      if (idx === -1) continue;
      value = (value << 5) | idx;
      bits += 5;
      if (bits >= 8) {
        bits -= 8;
        result.push((value >> bits) & 0xff);
      }
    }
    return new Uint8Array(result);
  };

  const hmacSha1 = async (key: Uint8Array, message: Uint8Array): Promise<Uint8Array> => {
    const cryptoKey = await crypto.subtle.importKey("raw", key as unknown as BufferSource, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
    const sig = await crypto.subtle.sign("HMAC", cryptoKey, message as unknown as BufferSource);
    return new Uint8Array(sig);
  };

  const generateTOTP = async (counter: number): Promise<string> => {
    const key = base32Decode(secret);
    const buf = new ArrayBuffer(8);
    const view = new DataView(buf);
    view.setUint32(0, Math.floor(counter / 0x100000000));
    view.setUint32(4, counter & 0xffffffff);
    const hmac = await hmacSha1(key, new Uint8Array(buf));
    const offset = hmac[hmac.length - 1] & 0x0f;
    const binary = ((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff);
    const otp = binary % 1000000;
    return otp.toString().padStart(6, "0");
  };

  // Check current and adjacent windows
  for (let i = -window; i <= window; i++) {
    const counter = Math.floor((now + i * step) / step);
    // Synchronous check - need to handle async
  }
  return false;
};

// Async TOTP verification
export const totpVerifyAsync = async (secret: string, code: string, window = 1): Promise<boolean> => {
  const step = 30;
  const now = Math.floor(Date.now() / 1000);
  const base32Decode = (s: string): Uint8Array => {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    let bits = 0;
    let value = 0;
    const result: number[] = [];
    for (const char of s.toUpperCase()) {
      const idx = alphabet.indexOf(char);
      if (idx === -1) continue;
      value = (value << 5) | idx;
      bits += 5;
      if (bits >= 8) {
        bits -= 8;
        result.push((value >> bits) & 0xff);
      }
    }
    return new Uint8Array(result);
  };

  const hmacSha1 = async (key: Uint8Array, message: Uint8Array): Promise<Uint8Array> => {
    const cryptoKey = await crypto.subtle.importKey("raw", key as unknown as BufferSource, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
    const sig = await crypto.subtle.sign("HMAC", cryptoKey, message as unknown as BufferSource);
    return new Uint8Array(sig);
  };

  const generateTOTP = async (counter: number): Promise<string> => {
    const key = base32Decode(secret);
    const buf = new ArrayBuffer(8);
    const view = new DataView(buf);
    view.setUint32(0, Math.floor(counter / 0x100000000));
    view.setUint32(4, counter & 0xffffffff);
    const hmac = await hmacSha1(key, new Uint8Array(buf));
    const offset = hmac[hmac.length - 1] & 0x0f;
    const binary = ((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff);
    const otp = binary % 1000000;
    return otp.toString().padStart(6, "0");
  };

  for (let i = -window; i <= window; i++) {
    const counter = Math.floor((now + i * step) / step);
    const otp = await generateTOTP(counter);
    if (otp === code) return true;
  }
  return false;
};

export const sendEmail = async (env: Bindings, to: string, subject: string, html: string): Promise<boolean> => {
  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "ShieldX <noreply@shieldex.dev>",
        to: [to],
        subject,
        html,
      }),
    });
    return res.ok;
  } catch { // fail-open: ignore non-critical failure
    return false;
  }
};

