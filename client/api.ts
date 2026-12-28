// Fetch wrapper with auth token and 401 refresh-and-retry
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://shieldstack-api.shieldstalk.workers.dev";

async function refreshToken(): Promise<string | null> {
  const rt = typeof window !== "undefined" ? localStorage.getItem("refresh_token") : null;
  if (!rt) return null;
  try {
    const res = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: rt }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.token) {
      localStorage.setItem("token", data.token);
      if (data.refresh_token) {
        localStorage.setItem("refresh_token", data.refresh_token);
      }
      return data.token;
    }
    return null;
  } catch {
    return null;
  }
}

async function authedFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  if (!token) {
    if (typeof window !== "undefined") window.location.href = "/login";
    throw new Error("No token");
  }
  const headers = new Headers(options.headers || {});
  headers.set("Authorization", `Bearer ${token}`);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  if (res.status === 401) {
    const newToken = await refreshToken();
    if (newToken) {
      headers.set("Authorization", `Bearer ${newToken}`);
      return fetch(`${API_BASE}${endpoint}`, { ...options, headers });
    }
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("refresh_token");
      window.location.href = "/login";
    }
    throw new Error("Unauthorized");
  }
  return res;
}

export const api = {
  async get<T>(endpoint: string): Promise<T> {
    const res = await authedFetch(endpoint);
    return res.json() as Promise<T>;
  },

  async post<T, B>(endpoint: string, body: B): Promise<T> {
    const res = await authedFetch(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
    });
    return res.json() as Promise<T>;
  },

  async patch<T, B>(endpoint: string, body: B): Promise<T> {
    const res = await authedFetch(endpoint, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
    return res.json() as Promise<T>;
  },

  async postScan<T>(endpoint: string, body: any): Promise<T> {
    const res = await authedFetch(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
    });
    if (res.status === 404) {
      // Scan not found — 404 means cross-tenant access attempt
      return {} as T;
    }
    return res.json() as Promise<T>;
  },
};