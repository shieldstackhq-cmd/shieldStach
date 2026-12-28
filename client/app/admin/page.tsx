"use client"
import { apiBase, authFetch, getToken } from "../../lib/auth-client";

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Users, Activity, DollarSign, ShieldCheck, AlertTriangle, CheckCircle2 } from "lucide-react"

import AdminKpiCard from "./components/AdminKpiCard"
import AdminDonutCard from "./components/AdminDonutCard"
import AdminProgressRow from "./components/AdminProgressRow"
import AdminRecentTable from "./components/AdminRecentTable"
import AdminActivityFeed from "./components/AdminActivityFeed"

const API = apiBase()

export default function AdminOverviewPage() {
  const router = useRouter()
  const [overview, setOverview] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<"scans" | "failures" | "tenants">("scans")

  useEffect(() => {
    const load = async () => {
      const token = getToken()
      if (!token) { router.replace("/login"); return }
      try {
        const res = await authFetch(`${API}/api/admin/overview`, {
          headers: {},
        })
        if (res.status === 403) { router.replace("/login"); return }
        if (!res.ok) throw new Error("Failed")
        const data = await res.json()
        setOverview(data)
      } catch (e) {
        console.error(e)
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

  if (!overview) {
    return (
      <div className="min-h-screen w-full bg-[#0A0A0A] text-[#F5F3EF] flex items-center justify-center">
        <p className="text-white/60">No overview data available</p>
      </div>
    )
  }

  const {
    tenants_total = 0,
    tenants_active_7d = 0,
    scans_total_7d = 0,
    scans_failed_7d = 0,
    revenue_mrr_cents = 0,
    revenue_by_plan = {},
    pending_approvals = 0,
    failed_webhooks_24h = 0,
  } = overview

  const activityItems = [
    ...(failed_webhooks_24h > 0
      ? [
          {
            id: "fw",
            icon: AlertTriangle,
            iconTint: "bg-red-500/10",
            iconColor: "text-red-400",
            title: "Failed alert",
            subtitle: "Failed alert — check support queue",
            time: "recent",
            href: "/admin/support",
          },
        ]
      : []),
    ...(pending_approvals > 0
      ? [
          {
            id: "pa",
            icon: CheckCircle2,
            iconTint: "bg-[#A78BFA]/10",
            iconColor: "text-[#A78BFA]",
            title: "Approval required",
            subtitle: `${pending_approvals} pending approval${pending_approvals > 1 ? "s" : ""}`,
            time: "recent",
            href: "/admin/support",
          },
        ]
      : []),
  ]

  return (
    <main className="p-6">
      {/* Row 1: 4 KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <AdminKpiCard
          label="Total tenants"
          value={tenants_total}
          deltaText={`+${tenants_active_7d} this week`}
          deltaPositive={tenants_active_7d > 0}
          icon={Users}
          sparklineNote="no trend data yet"
        />
        <AdminKpiCard
          label="Active (7d)"
          value={tenants_active_7d}
          deltaText="—"
          deltaNeutral
          icon={Activity}
          sparklineNote="no trend data yet"
        />
        <AdminKpiCard
          label="MRR"
          value={`$${(revenue_mrr_cents / 100).toLocaleString()}`}
          deltaNeutral
          deltaText="—"
          icon={DollarSign}
          sparklineNote="no trend data yet"
        />
        <AdminKpiCard
          label="Scans (7d)"
          value={scans_total_7d}
          deltaText={`${scans_failed_7d} failed`}
          deltaPositive={scans_failed_7d === 0}
          icon={ShieldCheck}
          sparklineNote="no trend data yet"
        />
      </div>

      {/* Row 2: Scans overview + Revenue by plan donut */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Left: Scans overview card (2/3) */}
        <div className="lg:col-span-2 rounded-xl border border-white/[0.08] bg-[#0D0D12] p-6">
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm font-medium text-[#F5F3EF]">Scans</p>
            <p className="text-[11px] text-white/60">Scans and failures — last 7 days</p>
          </div>
          <div className="flex gap-2 mb-4 rounded-lg bg-[#111827] p-1 w-fit">
            {(["scans", "failures", "tenants"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  tab === t
                    ? "bg-[#A78BFA] text-[#0A0A0A]"
                    : "text-white/60 hover:text-[#F5F3EF]"
                }`}
              >
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
          <div className="h-48 rounded-xl bg-[#111827] flex items-center justify-center">
            <p className="text-[12px] text-white/60">No trend data yet</p>
          </div>
        </div>

        {/* Right: Revenue by plan donut + Pending approvals (1/3) */}
        <div className="space-y-4">
          <AdminDonutCard
            title="Revenue by plan"
            centerLabel={tenants_total.toString()}
            centerSub="Total tenants"
            items={[
              { label: "Free", value: revenue_by_plan?.free || 0, color: "#A78BFA" },
              { label: "Starter", value: revenue_by_plan?.starter || 0, color: "#F97316" },
              { label: "Growth", value: revenue_by_plan?.growth || 0, color: "#3B82F6" },
              { label: "Enterprise", value: revenue_by_plan?.enterprise || 0, color: "#EF4444" },
            ]}
          />
          <AdminProgressRow
            label="Pending approvals"
            value={pending_approvals}
            target={5}
            pct={(pending_approvals / 5) * 100}
            subLabel="Target: 5"
            linkHref="/admin/support"
            linkText="Review →"
          />
        </div>
      </div>

      {/* Row 3: Recent tenants table + Support queue feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Recent tenants table (2/3) */}
        <div className="lg:col-span-2">
          <AdminRecentTable
            title="Recent tenants"
            subhead="Latest 5 tenants"
            viewAllHref="/admin/tenants"
            viewAllLabel="View all →"
            emptyText="No tenants yet"
          >
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/[0.06]">
                  <th className="px-4 py-2 text-left text-[10px] uppercase tracking-wider text-white/60">Name</th>
                  <th className="px-4 py-2 text-left text-[10px] uppercase tracking-wider text-white/60">Plan</th>
                  <th className="px-4 py-2 text-left text-[10px] uppercase tracking-wider text-white/60">Owner</th>
                  <th className="px-4 py-2 text-left text-[10px] uppercase tracking-wider text-white/60">Created</th>
                  <th className="px-4 py-2 text-right text-[10px] uppercase tracking-wider text-white/60">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {(overview.recent_tenants || []).map((row: any) => (
                  <tr key={row.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center">
                          <span className="text-[10px] font-medium text-white/60">
                            {(row.name || "?").charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="text-[13px] text-[#F5F3EF]">{row.name || "—"}</p>
                          <p className="text-[10px] text-white/60">{row.slug || ""}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-[11px] text-[#A78BFA] bg-[#A78BFA]/10 px-2 py-0.5 rounded">
                        {row.plan || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[12px] text-white/60">{row.owner_email || "—"}</td>
                    <td className="px-4 py-3 text-[12px] text-white/60">
                      {row.created_at ? new Date(row.created_at).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link href={`/admin/tenants/detail?id=${row.id}`} className="text-[11px] text-[#A78BFA] hover:underline mr-2">
                        View
                      </Link>
                      <button
                        onClick={async () => {
                          const token = getToken()
                          if (!token) { router.replace("/login"); return }
                          try {
                            await authFetch(`${API}/api/admin/tenants/${row.id}/suspend`, {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ reason: "Admin suspended from overview" }),
                            })
                            window.location.reload()
                          } catch (e) {
                            console.error(e)
                          }
                        }}
                        className="text-[11px] text-red-400 hover:underline"
                      >
                        Suspend
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminRecentTable>
        </div>

        {/* Right: Support queue feed (1/3) */}
        <div>
          <AdminActivityFeed
            title="Support queue"
            viewAllHref="/admin/support"
            viewAllLabel="View all →"
            items={activityItems}
            emptyText="All clear"
          />
        </div>
      </div>
    </main>
  )
}
