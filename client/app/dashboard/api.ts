"use client";

import { apiBase, authFetch } from "../../lib/auth-client";

const baseUrl = apiBase();

export const api = {
  get: async <T>(endpoint: string, init: RequestInit = {}): Promise<T> => {
    const res = await authFetch(`${baseUrl}${endpoint}`, {
      headers: {
        "Content-Type": "application/json",
        ...init.headers,
      },
      ...init,
    });
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return res.json();
  },
  post: async <T>(endpoint: string, body?: unknown, init: RequestInit = {}): Promise<T> => {
    const res = await authFetch(`${baseUrl}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...init.headers,
      },
      body: body ? JSON.stringify(body) : undefined,
      ...init,
    });
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return res.json();
  },
  put: async <T>(endpoint: string, body?: unknown, init: RequestInit = {}): Promise<T> => {
    const res = await authFetch(`${baseUrl}${endpoint}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...init.headers,
      },
      body: body ? JSON.stringify(body) : undefined,
      ...init,
    });
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return res.json();
  },
  delete: async <T>(endpoint: string, init: RequestInit = {}): Promise<T> => {
    const res = await authFetch(`${baseUrl}${endpoint}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        ...init.headers,
      },
      ...init,
    });
    if (!res.ok) throw new Error(`API error ${res.status}`);
    return res.json();
  },
};
