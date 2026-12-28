"use client"
import { apiBase } from "../../../lib/auth-client";

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

const API = apiBase()

export default function AdminHealthPage() {
  const router = useRouter()
  const [health, setHealth] = useState({
    db: { ok: false },
    scanner: { ok: false },
    "5xx_24h": 0,
    uptime: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null
      if (!token) { router.replace("/login"); return }
      try {
        const res = await fetch(`${API}/api/admin/health`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (res.status === 401 || res.status === 403) { router.replace("/login"); return }
        if (!res.ok) throw new Error("Failed")
        const data = await res.json()
        setHealth({
          db: { ok: data?.db?.ok ?? false },
          scanner: { ok: data?.scanner?.ok ?? false },
          "5xx_24h": data?.["5xx_24h"] ?? 0,
          uptime: data?.uptime ?? 0,
        })
      } catch (e) {
        console.error(e)
        setError("Failed to load health")
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [router])

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-[#0A0A0A] text-[#F5F3EF] flex items-center justify-center">
        <div className="animate-pulse text-white/60 text-sm">Loading…</div>
      </div>
    )
  }

  const cards = [
    {
      label: "Database",
      status: health.db.ok ? "OK" : "FAIL",
      ok: health.db.ok,
    },
    {
      label: "Scanner",
      status: health.scanner.ok ? "OK" : "FAIL",
      ok: health.scanner.ok,
    },
    {
      label: "5xx (24h)",
      status: health["5xx_24h"].toString(),
      ok: health["5xx_24h"] === 0,
    },
    {
      label: "Uptime",
      status: `${Math.round(health.uptime)}s`,
      ok: true,
    },
  ]

  return (
    <main className="p-6">
      <div className="mb-6">
        <p className="text-[11px] uppercase tracking-widest text-white/60 mb-1">Health</p>
        <h1 className="text-xl font-medium text-[#F5F3EF]">System health</h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {cards.map((c) => (
          <div
            key={c.label}
            className="rounded-xl border border-white/[0.08] bg-[#0D0D12] p-4"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] uppercase tracking-widest text-white/60">{c.label}</p>
              <span
                className={`w-2 h-2 rounded-full ${
                  c.ok ? "bg-emerald-400" : "bg-red-400"
                }`}
              />
            </div>
            <p
              className={`text-[22px] font-medium tabular-nums ${
                c.ok ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {c.status}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <p className="text-white/60 text-sm mb-3">
          <a href="/readyz" target="_blank" className="text-[#A78BFA] hover:underline">
            Check /readyz
          </a>{" "}
          and{" "}
          <a href="https://www.uptimerobot.com" target="_blank" className="text-[#A78BFA] hover:underline">
            UptimeRobot
          </a>
        </p>
      </div>
    </main>
  )
}
