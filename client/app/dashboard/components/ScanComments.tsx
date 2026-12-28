"use client";

import { apiBase, authFetch } from "../../../lib/auth-client";
import { useState, useEffect } from "react";

const API_BASE = apiBase();

export default function ScanComments({ token, scanId }: { token: string; scanId: string }) {
  const [comments, setComments] = useState<Record<string, unknown>[]>([]);
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchComments = async () => {
      try {
        const res = await authFetch(`${API_BASE}/api/scans/${scanId}/comments`, { headers: {} });
        if (!res.ok) throw new Error("Could not load comments");
        const data = await res.json();
        setComments(Array.isArray(data) ? data : []);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    fetchComments();
  }, [token, scanId]);

  const postComment = async () => {
    if (!body.trim()) return;
    try {
      const res = await authFetch(`${API_BASE}/api/scans/${scanId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      if (!res.ok) throw new Error("Failed to post comment");
      const c = await res.json();
      setComments((prev) => [...prev, c]);
      setBody("");
    } catch {
      // ignore
    }
  };

  if (loading) return <div className="text-gray-400">Loading comments...</div>;

  return (
    <div className="space-y-2">
      {comments.map((c) => (
        <div key={String(c.id)} className="bg-gray-800 p-2 rounded text-sm">
          <span className="text-gray-300">{String(c.body)}</span>
          <span className="text-gray-500 text-xs ml-2">{new Date(String(c.created_at)).toLocaleString()}</span>
        </div>
      ))}
      <div className="flex gap-2">
        <input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Add a comment..." className="bg-gray-800 text-white px-2 py-1 rounded flex-1" />
        <button onClick={postComment} className="bg-purple-600 text-white px-3 py-1 rounded">Post</button>
      </div>
    </div>
  );
}