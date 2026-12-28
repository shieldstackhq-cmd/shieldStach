"use client";

import { apiBase, authFetch } from "../../../lib/auth-client";
import { useState, useEffect } from "react";

const API_BASE = apiBase();

export default function TeamCard({ token }: { token: string }) {
  const [members, setMembers] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        const res = await authFetch(`${API_BASE}/api/tenants/members`, { headers: {} });
        if (!res.ok) throw new Error("Could not load members");
        const data = await res.json();
        setMembers(Array.isArray(data) ? data : []);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchMembers();
  }, [token]);

  const inviteMember = async () => {
    try {
      const res = await authFetch(`${API_BASE}/api/tenants/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      if (!res.ok) throw new Error("Failed to invite");
      const data = await res.json();
      alert(`Invite link: ${data.invite_url}`);
      setEmail("");
    } catch (e: any) {
      setError(e.message);
    }
  };

  if (loading) return <div className="text-gray-400">Loading team...</div>;
  if (error) return <div className="text-[#64748B]">{error}</div>;

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@example.com" className="bg-gray-800 text-white px-2 py-1 rounded flex-1" />
        <select value={role} onChange={(e) => setRole(e.target.value)} className="bg-gray-800 text-white px-2 py-1 rounded">
          <option value="member">Member</option>
          <option value="viewer">Viewer</option>
          <option value="admin">Admin</option>
        </select>
        <button onClick={inviteMember} className="bg-purple-600 text-white px-3 py-1 rounded">Invite</button>
      </div>
      {members.length === 0 ? (
        <div className="text-gray-500">No team members yet.</div>
      ) : (
        <ul>
          {members.map((m) => (
            <li key={String(m.id)} className="flex justify-between items-center bg-gray-800 p-2 rounded">
              <span>{String(m.email)} ({String(m.role)})</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}