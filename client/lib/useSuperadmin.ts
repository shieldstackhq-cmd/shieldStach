"use client";

import { apiBase, authFetch, getToken } from "./auth-client";

import { useEffect, useState, useCallback } from "react";

const API = apiBase();

export function useSuperadmin() {
  const [isSuperadmin, setIsSuperadmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  // Check localStorage first (set on login)
  useEffect(() => {
    try {
      const cached = localStorage.getItem("superadmin");
      if (cached !== null) {
        setIsSuperadmin(JSON.parse(cached));
        setLoading(false);
        return;
      }
    } catch {}
    fetchMe();
  }, []);

  const fetchMe = useCallback(async () => {
    try {
      const token = getToken();
      if (!token) {
        setIsSuperadmin(null);
        setLoading(false);
        return;
      }
      const res = await authFetch(`${API}/api/tenants/me`, {
        headers: {},
      });
      const d = await res.json();
      const isSuper = d?.is_superadmin === true;
      setIsSuperadmin(isSuper);
      // Cache in localStorage
      try {
        localStorage.setItem("superadmin", JSON.stringify(isSuper));
      } catch {}
    } catch {
      setIsSuperadmin(false);
    } finally {
      setLoading(false);
    }
  }, []);

  return { isSuperadmin, loading, refresh: fetchMe };
}
