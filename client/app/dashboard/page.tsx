"use client";
import { useState, useEffect } from "react";
import axios from "axios";

export default function DashboardPage() {
  const [user, setUser] = useState(null);
  const [scans, setScans] = useState<{ id: string; targetUrl: string; status: string; score: string }[]>([]);
  const [targetUrl, setTargetUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/auth/login";
      return;
    }
    axios.get("http://localhost:8787/api/auth/me", { headers: { Authorization: `Bearer ${token}` } })
      .then(r => setUser(r.data.user))
      .catch(() => window.location.href = "/auth/login");
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    axios.get("http://localhost:8787/api/scans", { headers: { Authorization: `Bearer ${token}` } })
      .then(r => setScans(r.data))
      .catch(setError);
  }, []);

  const startScan = async () => {
    if (!targetUrl) return;
    const token = localStorage.getItem("token");
    if (!token) return;
    const res = await axios.post("http://localhost:8787/api/scans", { targetUrl }, { headers: { Authorization: `Bearer ${token}` } });
    setScans(prev => [...prev, { id: res.data.scanId, targetUrl, status: "pending", score: "pending" }]);
    setTargetUrl("");
  };

  return (
    <div className="container">
      <h1>ShieldStack Dashboard</h1>
      {user && (
        <div className="card">
          <p>Welcome, <strong>{user.email}</strong> ({user.role})</p>
          <p>Tenant: <strong>{user.tenantId}</strong></p>
        </div>
      )}
      <div className="card">
        <h2>Security Scan</h2>
        <input className="input" placeholder="Target URL" value={targetUrl} onChange={(e) => setTargetUrl(e.target.value)} />
        <button className="btn" onClick={startScan}>Start Scan</button>
        {error && <p style={{ color: "#ef4444" }}>{error}</p>}
      </div>

      {scans.length > 0 && (
        <div className="grid">
          {scans.map((s) => (
            <div key={s.id} className="card">
              <div style={{ fontWeight: 600, marginBottom: 8 }}>Target: {s.targetUrl}</div>
              <span className={`status ${s.status}`}>{s.status}</span>
              <span className={`status ${s.score}`}>{s.score}</span>
              <a href={`/scan/${s.id}`} style={{ color: "#3b82f6", marginTop: 8, display: "block" }}>View Details</a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
