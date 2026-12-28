"use client";

import { apiBase, authFetch } from "../../../lib/auth-client";
import { useState, useEffect } from "react";

const API_BASE = apiBase();

export default function ApiKeysCard({ token }: { token: string }) {
  const [keys, setKeys] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newKey, setNewKey] = useState("");
  const [name, setName] = useState("");

  useEffect(() => {
    const fetchKeys = async () => {
      try {
        const res = await authFetch(`${API_BASE}/api/api-keys`, { headers: {} });
        if (!res.ok) throw new Error("API keys not available");
        const data = await res.json();
        setKeys(Array.isArray(data) ? data : []);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchKeys();
  }, [token]);

  const revokeKey = async (id: string) => {
    try {
      const res = await authFetch(`${API_BASE}/api/api-keys/${id}`, { method: "DELETE", headers: {} });
      if (!res.ok) throw new Error("Failed to revoke key");
      setKeys((prev) => prev.filter((k) => String(k.id) !== id));
    } catch (e: any) {
      setError(e.message);
    }
  };

  const createKey = async () => {
    try {
      const res = await authFetch(`${API_BASE}/api/api-keys`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) throw new Error("Failed to create key");
      const data = await res.json();
      setNewKey(data.key);
      setKeys((prev) => [data, ...prev]);
      setName("");
    } catch (e: any) {
      setError(e.message);
    }
  };

  if (loading) return <div className="text-gray-400">Loading API keys...</div>;
  if (error) return <div className="text-[#64748B]">{error}</div>;

  return (
    <div className="space-y-4">
      {newKey && (
        <div className="bg-yellow-900/50 p-2 rounded text-yellow-300 text-sm">
          New key (copy now, shown once): {newKey}
        </div>
      )}
      <div className="flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Key name" className="bg-gray-800 text-white px-2 py-1 rounded flex-1" />
        <button onClick={createKey} className="bg-purple-600 text-white px-3 py-1 rounded">Create</button>
      </div>
      {keys.length === 0 ? (
        <div className="text-gray-500">No API keys yet.</div>
      ) : (
        <ul>
          {keys.map((k) => (
            <li key={String(k.id)} className="flex justify-between items-center bg-gray-800 p-2 rounded">
              <span>{String(k.name)} ({String(k.prefix)}...)</span>
              <button onClick={() => revokeKey(String(k.id))} className="text-[#64748B] text-sm">Revoke</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}