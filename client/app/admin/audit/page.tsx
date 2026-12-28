"use client"
import { apiBase } from "../../../lib/auth-client";

import { useEffect, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"

const API = apiBase()

export default function AdminAuditPage() {
  const router = useRouter()
  const params = useSearchParams()
  const [logs, setLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState("")
  const [offset, setOffset] = useState(0)
  const [total, setTotal] = useState(0)
  const limit = 50

  useEffect(() => {
    const load = async () => {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null
      if (!token) { router.replace("/login"); return }
      try {
        let url = `${API}/api/admin/audit?limit=${limit}&offset=${offset}`
        if (filter) url += `&action=${filter}`

        const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (res.status === 403) { router.replace("/login"); return }
        if (!res.ok) throw new Error("Failed")
        const data = await res.json()
        setLogs(data.rows || [])
        setTotal(data.total || 0)
        setLoading(false)
      } catch (e) {
        console.error(e)
        setLoading(false)
      }
    }
    load()
  }, [router, filter, offset])

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-[#0A0A0A] text-[#F5F3EF] flex items-center justify-center">
        <div className="animate-pulse text-white/60 text-sm">Loading…</div>
      </div>
    )
  }

  const relativeTime = (dateStr: string) => {
    if (!dateStr) return "—"
    return new Date(dateStr).toLocaleString()
  }

  const filters = [
    { key: "", label: "All" },
    { key: "tenant_suspended", label: "Tenant Suspend" },
    { key: "tenant_activated", label: "Tenant Activate" },
    { key: "tenant_deleted", label: "Tenant Delete" },
    { key: "sessions_revoked", label: "Sessions Revoked" },
    { key: "approval_approved", label: "Approval Approved" },
    { key: "approval_rejected", label: "Approval Rejected" },
  ]

  return (
    <main className="p-6">
      <div className="mb-6">
        <p className="text-[11px] uppercase tracking-widest text-white/60 mb-1">Audit</p>
        <h1 className="text-xl font-medium text-[#F5F3EF]">Audit log</h1>
      </div>

      <div className="flex gap-1 rounded-lg bg-[#111827] p-1 mb-6 w-fit flex-wrap">
        {filters.map((f) => (
          <button
            key={f.key || "all"}
            onClick={() => { setFilter(f.key); setOffset(0) }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              filter === f.key
                ? "bg-[#A78BFA] text-[#0A0A0A]"
                : "text-white/60 hover:text-[#F5F3EF]"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {logs.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#0D0D12] p-12 text-center">
          <p className="text-[13px] text-white/60">No audit entries yet</p>
        </div>
      ) : (
        <div className="rounded-xl border border-white/[0.08] bg-[#0D0D12] overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/[0.06]">
                <th className="px-4 py-3 text-left text-[10px] uppercase tracking-wider text-white/60">When</th>
                <th className="px-4 py-3 text-left text-[10px] uppercase tracking-wider text-white/60">Admin</th>
                <th className="px-4 py-3 text-left text-[10px] uppercase tracking-wider text-white/60">Action</th>
                <th className="px-4 py-3 text-left text-[10px] uppercase tracking-wider text-white/60">Target</th>
                <th className="px-4 py-3 text-left text-[10px] uppercase tracking-wider text-white/60">Metadata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {logs.map((l: any) => (
                <tr key={l.id} className="hover:bg-white/[0.03]">
                  <td className="px-4 py-3 text-[12px] text-white/60">{relativeTime(l.created_at)}</td>
                  <td className="px-4 py-3 text-[12px] text-white/60">
                    {l.admin_user_id ? `admin ${l.admin_user_id.substring(0, 8)}…` : "—"}
                  </td>
                  <td className="px-4 py-3 text-[12px] text-[#F5F3EF]">{l.action || "—"}</td>
                  <td className="px-4 py-3 text-[12px] text-white/60">
                    {l.target_type ? `${l.target_type} (${l.target_id ? l.target_id.substring(0, 8) + "…" : "—"})` : "—"}
                  </td>
                  <td className="px-4 py-3 text-[11px] text-white/60 font-mono">
                    {JSON.stringify(l.metadata || {}).substring(0, 80)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between px-4 py-3 border-t border-white/[0.06]">
            <p className="text-[11px] text-white/60">
              Showing {offset + 1}–{Math.min(offset + limit, total)} of {total}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setOffset(Math.max(0, offset - limit))}
                disabled={offset === 0}
                className="text-[11px] text-white/60 hover:text-[#F5F3EF] px-3 py-1.5 rounded border border-white/[0.08] disabled:opacity-30"
              >
                Prev
              </button>
              <button
                onClick={() => setOffset(offset + limit)}
                disabled={offset + limit >= total}
                className="text-[11px] text-white/60 hover:text-[#F5F3EF] px-3 py-1.5 rounded border border-white/[0.08] disabled:opacity-30"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
