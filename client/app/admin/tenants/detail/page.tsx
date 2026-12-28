"use client"

import { useEffect, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Loader2 } from "lucide-react"

import { apiBase, getToken } from "../../../../lib/auth-client"
const API = apiBase()

export default function AdminTenantDetailPage() {
  const router = useRouter()
  const params = useSearchParams()
  const id = params.get("id")

  const [tenant, setTenant] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [confirmText, setConfirmText] = useState("")

  useEffect(() => {
    if (!id) return
    const load = async () => {
      const token = typeof window !== "undefined" ? getToken() : null
      if (!token) { router.replace("/login"); return }
      try {
        const res = await fetch(`${API}/api/admin/tenants/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (res.status === 403) { router.replace("/login"); return }
        if (!res.ok) throw new Error("Failed")
        const data = await res.json()
        setTenant(data)
      } catch (e) {
        console.error(e)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [id, router])

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-[#0A0A0A] text-[#F5F3EF] flex items-center justify-center">
        <div className="animate-pulse text-white/60 text-sm">Loading…</div>
      </div>
    )
  }

  if (!tenant) {
    return (
      <div className="min-h-screen w-full bg-[#0A0A0A] text-[#F5F3EF] flex items-center justify-center">
        <p className="text-white/60">Tenant not found</p>
      </div>
    )
  }

  const handleSuspend = async () => {
    setActing(true)
    setError(null)
    const token = typeof window !== "undefined" ? getToken() : null
    if (!token) { router.replace("/login"); return }
    try {
      const res = await fetch(`${API}/api/admin/tenants/${id}/suspend`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Admin suspended" }),
      })
      if (res.status === 401 || res.status === 403) { router.replace("/login"); return }
      if (!res.ok) {
        const b = await res.json()
        setError(b?.error || b?.detail || "Suspend failed")
        return
      }
      setToast("Tenant suspended")
      setTimeout(() => { setToast(null); window.location.reload() }, 1500)
    } catch (e) {
      console.error(e)
      setError("Network error")
    } finally {
      setActing(false)
    }
  }

  const handleActivate = async () => {
    setActing(true)
    setError(null)
    const token = typeof window !== "undefined" ? getToken() : null
    if (!token) { router.replace("/login"); return }
    try {
      const res = await fetch(`${API}/api/admin/tenants/${id}/activate`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.status === 401 || res.status === 403) { router.replace("/login"); return }
      if (!res.ok) {
        const b = await res.json()
        setError(b?.error || b?.detail || "Activate failed")
        return
      }
      setToast("Tenant activated")
      setTimeout(() => { setToast(null); window.location.reload() }, 1500)
    } catch (e) {
      console.error(e)
      setError("Network error")
    } finally {
      setActing(false)
    }
  }

  const handleDelete = async () => {
    setDeleteOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!tenant?.tenant?.name) return
    setActing(true)
    setError(null)
    const token = typeof window !== "undefined" ? getToken() : null
    if (!token) { router.replace("/login"); return }
    try {
      const res = await fetch(`${API}/api/admin/tenants/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: `DELETE ${tenant.tenant.name}` }),
      })
      if (res.status === 401 || res.status === 403) { router.replace("/login"); return }
      if (!res.ok) {
        const b = await res.json()
        setError(b?.error || b?.detail || "Delete failed")
        return
      }
      setDeleteOpen(false)
      setToast("Tenant deleted")
      setTimeout(() => { setToast(null); window.location.href = "/admin/tenants" }, 1500)
    } catch (e) {
      console.error(e)
      setError("Network error")
    } finally {
      setActing(false)
    }
  }

  const handleDeleteCancel = () => {
    setDeleteOpen(false)
    setConfirmText("")
  }

  return (
    <main className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[#F8FAFC] mb-2">
          {tenant.tenant?.name || "Tenant"}
        </h1>
        <p className="text-[#94A3B8] text-sm">
          Slug: {tenant.tenant?.slug || "—"} | Plan: {tenant.tenant?.plan || "—"}
        </p>
      </div>

      {/* Tenant info card */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="rounded-xl border border-white/7 bg-[#111827] p-4">
          <p className="text-[10px] uppercase tracking-widest text-[#64748B] mb-2">Vendors</p>
          <span className="font-display text-xl text-[#F8FAFC]">{tenant.vendors_count || 0}</span>
        </div>
        <div className="rounded-xl border border-white/7 bg-[#111827] p-4">
          <p className="text-[10px] uppercase tracking-widest text-[#64748B] mb-2">AI Systems</p>
          <span className="font-display text-xl text-[#F8FAFC]">{tenant.ai_systems_count || 0}</span>
        </div>
        <div className="rounded-xl border border-white/7 bg-[#111827] p-4">
          <p className="text-[10px] uppercase tracking-widest text-[#64748B] mb-2">Share Links</p>
          <span className="font-display text-xl text-[#F8FAFC]">{tenant.share_links_count || 0}</span>
        </div>
        <div className="rounded-xl border border-white/7 bg-[#111827] p-4">
          <p className="text-[10px] uppercase tracking-widest text-[#64748B] mb-2">Compliance</p>
          <span className="font-display text-xl text-[#F8FAFC]">{tenant.compliance_coverage || 0}%</span>
        </div>
      </div>

      {/* Users list */}
      <div className="mb-6">
        <h2 className="text-lg font-bold text-[#F8FAFC] mb-3">Users</h2>
        <div className="overflow-x-auto rounded-xl border border-white/7 bg-[#111827]">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/7">
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Email</th>
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Role</th>
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Superadmin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/7">
              {(tenant.users || []).map((u: any) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 text-[#F8FAFC]">{u.email}</td>
                  <td className="px-4 py-3 text-[#94A3B8]">{u.role}</td>
                  <td className="px-4 py-3 text-[#94A3B8]">
                    {u.is_superadmin ? (
                      <span className="text-[#A78BFA]">Yes</span>
                    ) : (
                      "No"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent scans */}
      <div className="mb-6">
        <h2 className="text-lg font-bold text-[#F8FAFC] mb-3">Recent Scans (5)</h2>
        <div className="overflow-x-auto rounded-xl border border-white/7 bg-[#111827]">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/7">
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Target URL</th>
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Status</th>
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Findings</th>
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/7">
              {(tenant.recent_scans || []).map((s: any) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 text-[#F8FAFC] text-sm">{s.target_url || "—"}</td>
                  <td className="px-4 py-3 text-[#94A3B8]">{s.status || "—"}</td>
                  <td className="px-4 py-3 text-[#94A3B8]">{s.findings?.length || 0}</td>
                  <td className="px-4 py-3 text-[#94A3B8] text-sm">{s.created_at ? new Date(s.created_at).toLocaleDateString() : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent trust events */}
      <div className="mb-6">
        <h2 className="text-lg font-bold text-[#F8FAFC] mb-3">Recent Trust Events (10)</h2>
        <div className="overflow-x-auto rounded-xl border border-white/7 bg-[#111827]">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/7">
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Event Type</th>
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/7">
              {(tenant.recent_trust_events || []).map((e: any) => (
                <tr key={e.id}>
                  <td className="px-4 py-3 text-[#F8FAFC] text-sm">{e.event_type || "—"}</td>
                  <td className="px-4 py-3 text-[#94A3B8] text-sm">{e.created_at ? new Date(e.created_at).toLocaleDateString() : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-lg bg-red-500/10 border border-red-500/30 px-4 py-2 text-sm text-red-300">{error}</div>
      )}
      {toast && (
        <div className="fixed top-4 right-4 z-50 rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-4 py-2 text-sm text-emerald-300">{toast}</div>
      )}

      {/* Action buttons */}
      <div className="flex gap-2 mt-6">
        <button
          onClick={handleSuspend}
          disabled={acting}
          className="rounded-lg bg-red-500/20 text-red-400 px-4 py-2 text-sm hover:bg-red-500/30 transition-colors disabled:opacity-50 flex items-center gap-1"
        >
          {acting && <Loader2 size={12} className="animate-spin" />}
          Suspend
        </button>
        <button
          onClick={handleActivate}
          disabled={acting}
          className="rounded-lg bg-green-500/20 text-green-400 px-4 py-2 text-sm hover:bg-green-500/30 transition-colors disabled:opacity-50 flex items-center gap-1"
        >
          {acting && <Loader2 size={12} className="animate-spin" />}
          Activate
        </button>
        <button
          onClick={handleDelete}
          disabled={acting}
          className="rounded-lg bg-red-500/20 text-red-400 px-4 py-2 text-sm hover:bg-red-500/30 transition-colors disabled:opacity-50"
        >
          Delete
        </button>
      </div>

      {/* Delete modal */}
      {deleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-md rounded-xl border border-white/[0.08] bg-[#0D0D12] p-6">
            <h2 className="text-lg font-medium text-[#F5F3EF] mb-2">Delete tenant</h2>
            <p className="text-[13px] text-white/60 mb-4">
              Type DELETE {tenant?.tenant?.name} to confirm.
            </p>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={`DELETE ${tenant?.tenant?.name}`}
              className="w-full rounded-lg border border-white/[0.08] bg-[#111827] px-3 py-2 text-sm text-[#F5F3EF] mb-2"
              disabled={acting}
            />
            {error && (
              <p className="text-[12px] text-red-400 mb-3">{error}</p>
            )}
            <div className="flex gap-2 justify-end">
              <button
                onClick={handleDeleteCancel}
                disabled={acting}
                className="text-[12px] text-white/60 hover:text-[#F5F3EF] px-3 py-1.5 rounded border border-white/[0.08] disabled:opacity-30"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={acting || confirmText !== `DELETE ${tenant?.tenant?.name}`}
                className="text-[12px] bg-red-500/20 text-red-400 hover:bg-red-500/30 px-3 py-1.5 rounded border border-red-500/40 disabled:opacity-30 flex items-center gap-1"
              >
                {acting && <Loader2 size={12} className="animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}