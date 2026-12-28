// Shared auth helpers for client components.
// Centralizes API base, token retrieval, and authenticated fetch with refresh.

export function apiBase(): string {
  return process.env.NEXT_PUBLIC_API_URL || "https://shieldstack-api.shieldstalk.workers.dev";
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem("token");
  } catch {
    return null;
  }
}

async function refreshToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const rt = localStorage.getItem("refresh_token");
  if (!rt) return null;
  try {
    const res = await fetch(`${apiBase()}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: rt }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.token) {
      localStorage.setItem("token", data.token);
      if (data.refresh_token) localStorage.setItem("refresh_token", data.refresh_token);
      return data.token;
    }
    return null;
  } catch {
    return null;
  }
}

export async function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = getToken();
  const headers = new Headers(init.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }
  const fullUrl = url.startsWith("http") ? url : `${apiBase()}${url}`;
  let res = await fetch(fullUrl, { ...init, headers });
  if (res.status === 401) {
    const newToken = await refreshToken();
    if (newToken) {
      headers.set("Authorization", `Bearer ${newToken}`);
      res = await fetch(fullUrl, { ...init, headers });
    }
  }
  return res;
}
