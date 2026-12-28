"use client"
import { apiBase, authFetch, getToken } from "../../../lib/auth-client";

import { useCallback, useEffect, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Loader2 } from "lucide-react"

const API = apiBase()

type Tab = "failed_webhooks" | "failed_alerts" | "paused_tenants" | "pending_approvals" | "recent_errors"

export default function AdminSupportQueuePage() {
  const router = useRouter()
  const params = useSearchParams()
  const [tab, setTab] = useState<Tab>("failed_alerts")
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<{
    failed_webhooks: any[]
    failed_alerts: any[]
    paused_tenants: any[]
    pending_approvals: any[]
    recent_errors: any[]
  }>({
    failed_webhooks: [],
    failed_alerts: [],
    paused_tenants: [],
    pending_approvals: [],
    recent_errors: [],
  })
  const [actingId, setActingId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const load = useCallback(async () => {
    const token = getToken()
    if (!token) { router.replace("/login"); return }
    try {
      const [webhooks, alerts, paused, pending, errors] = await Promise.all([
        authFetch(`${API}/api/admin/support-queue?tab=failed_webhooks`, { headers: {} }).then((r) => r.json()),
        authFetch(`${API}/api/admin/support-queue?tab=failed_alerts`, { headers: {} }).then((r) => r.json()),
        authFetch(`${API}/api/admin/support-queue?tab=paused_tenants`, { headers: {} }).then((r) => r.json()),
        authFetch(`${API}/api/admin/support-queue?tab=pending_approvals`, { headers: {} }).then((r) => r.json()),
        authFetch(`${API}/api/admin/support-queue?tab=recent_errors`, { headers: {} }).then((r) => r.json()),
      ])
      setData({
        failed_webhooks: webhooks?.failed_webhooks || [],
        failed_alerts: alerts?.failed_alerts || [],
        paused_tenants: paused?.paused_tenants || [],
        pending_approvals: pending?.pending_approvals || [],
        recent_errors: errors?.recent_errors || [],
      })
      setLoading(false)
    } catch (e) {
      console.error(e)
      setLoading(false)
    }
  }, [router])

  useEffect(() => {
    load()
  }, [load])

  const handleApprove = async (id: string) => {
    const token = getToken()
    if (!token) { router.replace("/login"); return }
    setActingId(id)
    try {
      const res = await authFetch(`${API}/api/approvals/${id}/approve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })
      if (res.status === 401 || res.status === 403) { router.replace("/login"); return }
      if (!res.ok) {
        let msg = "Approve failed"
        try { const b = await res.json(); msg = b?.error || b?.detail || msg } catch {}
        setToast(msg)
        setTimeout(() => setToast(null), 3000)
        return
      }
      setData((prev) => ({
        ...prev,
        pending_approvals: prev.pending_approvals.filter((a) => a.id !== id),
      }))
      setToast("Approval granted")
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      console.error(e)
      setToast("Approve failed: network error")
      setTimeout(() => setToast(null), 3000)
    } finally {
      setActingId(null)
    }
  }

  const handleReject = async (id: string) => {
    const token = getToken()
    if (!token) { router.replace("/login"); return }
    setActingId(id)
    try {
      const res = await authFetch(`${API}/api/approvals/${id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      })
      if (res.status === 401 || res.status === 403) { router.replace("/login"); return }
      if (!res.ok) {
        let msg = "Reject failed"
        try { const b = await res.json(); msg = b?.error || b?.detail || msg } catch {}
        setToast(msg)
        setTimeout(() => setToast(null), 3000)
        return
      }
      setData((prev) => ({
        ...prev,
        pending_approvals: prev.pending_approvals.filter((a) => a.id !== id),
      }))
      setToast("Approval rejected")
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      console.error(e)
      setToast("Reject failed: network error")
      setTimeout(() => setToast(null), 3000)
    } finally {
      setActingId(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-[#0A0A0A] text-[#F5F3EF] flex items-center justify-center">
        <div className="animate-pulse text-white/60 text-sm">Loading…</div>
      </div>
    )
  }

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "failed_webhooks", label: "Failed Webhooks", count: data.failed_webhooks.length },
    { key: "failed_alerts", label: "Failed Alerts", count: data.failed_alerts.length },
    { key: "paused_tenants", label: "Paused Tenants", count: data.paused_tenants.length },
    { key: "pending_approvals", label: "Pending Approvals", count: data.pending_approvals.length },
    { key: "recent_errors", label: "Recent Errors", count: data.recent_errors.length },
  ]

  const relativeTime = (dateStr: string) => {
    if (!dateStr) return "—"
    const diff = Date.now() - new Date(dateStr).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return "just now"
    if (mins < 60) return `${mins} min ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs} hr ago`
    return new Date(dateStr).toLocaleDateString()
  }

  return (
    <main className="p-6">
      {toast && (
        <div className="fixed top-4 right-4 z-50 rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-4 py-2 text-sm text-emerald-300">{toast}</div>
      )}
      <div className="mb-6">
        <p className="text-[11px] uppercase tracking-widest text-white/60 mb-1">Support</p>
        <h1 className="text-xl font-medium text-[#F5F3EF]">Support queue</h1>
      </div>

      <div className="flex gap-1 rounded-lg bg-[#111827] p-1 mb-6 w-fit flex-wrap">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              tab === t.key
                ? "bg-[#A78BFA] text-[#0A0A0A]"
                : "text-white/60 hover:text-[#F5F3EF]"
            }`}
          >
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {tab === "failed_webhooks" && (
          data.failed_webhooks.length === 0 ? (
            <EmptyState icon="✓" title="All webhooks delivered successfully" subtitle="No failed webhook deliveries in the last 24 hours." />
          ) : (
            data.failed_webhooks.map((item: any) => (
              <div key={item.id} className="rounded-xl border border-white/[0.08] bg-[#0D0D12] p-4 flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-red-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] text-[#F5F3EF]">Failed webhook — {item.id}</p>
                  <p className="text-[11px] text-white/60 truncate">
                    Status {item.status_code || "—"} · {relativeTime(item.created_at)}
                  </p>
                </div>
                {item.tenant_id ? (
                  <Link href={`/admin/tenants/detail?id=${item.tenant_id}`} className="text-[11px] text-[#A78BFA] hover:underline">Inspect →</Link>
                ) : (
                  <span className="text-[11px] text-white/60">No tenant</span>
                )}
              </div>
            ))
          )
        )}

        {tab === "failed_alerts" && (
          data.failed_alerts.length === 0 ? (
            <EmptyState icon="✓" title="All alerts delivered" subtitle="No failed alert deliveries." />
          ) : (
            data.failed_alerts.map((item: any) => (
              <div key={item.id} className="rounded-xl border border-white/[0.08] bg-[#0D0D12] p-4 flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] text-[#F5F3EF]">Failed alert — {item.id}</p>
                  <p className="text-[11px] text-white/60 truncate">
                    {item.status || "failed"} · {relativeTime(item.created_at)}
                  </p>
                </div>
                {item.tenant_id ? (
                  <Link href={`/admin/tenants/detail?id=${item.tenant_id}`} className="text-[11px] text-[#A78BFA] hover:underline">Inspect →</Link>
                ) : (
                  <span className="text-[11px] text-white/60">No tenant</span>
                )}
              </div>
            ))
          )
        )}

        {tab === "paused_tenants" && (
          data.paused_tenants.length === 0 ? (
            <EmptyState icon="⏸" title="No paused tenants" subtitle="All tenants are active." />
          ) : (
            data.paused_tenants.map((item: any) => (
              <div key={item.id} className="rounded-xl border border-white/[0.08] bg-[#0D0D12] p-4 flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-red-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] text-[#F5F3EF]">{item.name || item.id}</p>
                  <p className="text-[11px] text-white/60 truncate">
                    Paused until {item.paused_until ? new Date(item.paused_until).toLocaleDateString() : "—"}
                  </p>
                </div>
                <Link href={`/admin/tenants/detail?id=${item.id}`} className="text-[11px] text-[#A78BFA] hover:underline">View →</Link>
              </div>
            ))
          )
        )}

        {tab === "pending_approvals" && (
          data.pending_approvals.length === 0 ? (
            <EmptyState icon="✓" title="No pending approvals" subtitle="All approval requests have been handled." />
          ) : (
            data.pending_approvals.map((item: any) => (
              <div key={item.id} className="rounded-xl border border-white/[0.08] bg-[#0D0D12] p-4 flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-[#A78BFA] shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] text-[#F5F3EF]">Approval required — {item.id}</p>
                  <p className="text-[11px] text-white/60 truncate">
                    {item.action_type || item.status || "pending"} · {relativeTime(item.created_at)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleApprove(item.id)}
                    disabled={actingId === item.id}
                    className="text-[11px] text-emerald-400 hover:underline px-2 py-1 rounded hover:bg-white/5 disabled:opacity-50 flex items-center gap-1"
                  >
                    {actingId === item.id && <Loader2 size={10} className="animate-spin" />}
                    Approve
                  </button>
                  <button
                    onClick={() => handleReject(item.id)}
                    disabled={actingId === item.id}
                    className="text-[11px] text-red-400 hover:underline px-2 py-1 rounded hover:bg-white/5 disabled:opacity-50 flex items-center gap-1"
                  >
                    {actingId === item.id && <Loader2 size={10} className="animate-spin" />}
                    Reject
                  </button>
                </div>
              </div>
            ))
          )
        )}

        {tab === "recent_errors" && (
          data.recent_errors.length === 0 ? (
            <EmptyState icon="✓" title="No recent errors" subtitle="No errors logged in the last 24 hours." />
          ) : (
            data.recent_errors.map((item: any) => (
              <div key={item.id} className="rounded-xl border border-white/[0.08] bg-[#0D0D12] p-4 flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-red-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] text-[#F5F3EF] truncate">{item.error_message || "Error"}</p>
                  <p className="text-[11px] text-white/60 truncate">
                    {item.route || "—"} · {relativeTime(item.created_at)}
                  </p>
                </div>
                {item.tenant_id ? (
                  <Link href={`/admin/tenants/detail?id=${item.tenant_id}`} className="text-[11px] text-[#A78BFA] hover:underline">Inspect →</Link>
                ) : (
                  <span className="text-[11px] text-white/60">—</span>
                )}
              </div>
            ))
          )
        )}
      </div>
    </main>
  )
}

function EmptyState({ icon, title, subtitle }: { icon: string; title: string; subtitle: string }) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#0D0D12] p-12 text-center">
      <div className="text-2xl mb-3">{icon}</div>
      <p className="text-[13px] text-white/60 mb-1">{title}</p>
      <p className="text-[11px] text-white/60">{subtitle}</p>
    </div>
  )
}
