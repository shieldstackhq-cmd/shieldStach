"use client"
import { apiBase, authFetch, getToken } from "../../../lib/auth-client";

import { useCallback, useEffect, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { Search, Loader2 } from "lucide-react"

import AdminSearchInput from "../components/AdminSearchInput"

const API = apiBase()

type Tenant = {
  id: string
  name: string
  slug?: string
  plan?: string
  owner_email?: string
  created_at?: string
  last_scan_at?: string
  paused_until?: string | null
}

export default function AdminTenantsPage() {
  const router = useRouter()
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [planFilter, setPlanFilter] = useState("")
  const [total, setTotal] = useState(0)
  const [offset, setOffset] = useState(0)
  const limit = 50

  const [deleteTarget, setDeleteTarget] = useState<Tenant | null>(null)
  const [confirmText, setConfirmText] = useState("")
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const [suspendingId, setSuspendingId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const load = useCallback(async () => {
    const token = getToken()
    if (!token) { router.replace("/login"); return }
    try {
      let url = `${API}/api/admin/tenants?limit=${limit}&offset=${offset}`
      if (search) url += `&q=${encodeURIComponent(search)}`
      if (planFilter) url += `&plan=${planFilter}`

      const res = await authFetch(url, {
        headers: {},
      })
      if (res.status === 403) { router.replace("/login"); return }
      if (!res.ok) throw new Error("Failed")
      const data = await res.json()
      setTenants(data.items || [])
      setTotal(data.total || 0)
      setLoading(false)
    } catch (e) {
      console.error(e)
      setLoading(false)
    }
  }, [router, search, planFilter, offset])

  useEffect(() => {
    load()
  }, [load])

  const handleSuspend = async (t: Tenant) => {
    const status = t.paused_until && new Date(t.paused_until) > new Date() ? "Paused" : "Active"
    if (status === "Active" && !confirm(`Suspend "${t.name}"?`)) return
    const token = getToken()
    if (!token) { router.replace("/login"); return }
    setSuspendingId(t.id)
    try {
      if (status === "Active") {
        const res = await authFetch(`${API}/api/admin/tenants/${t.id}/suspend`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: "Admin suspended" }),
        })
        if (res.status === 401 || res.status === 403) { router.replace("/login"); return }
        if (!res.ok) {
          let msg = "Suspend failed"
          try { const b = await res.json(); msg = b?.error || b?.detail || msg } catch {}
          setToast(msg)
          setTimeout(() => setToast(null), 3000)
          return
        }
      } else {
        const res = await authFetch(`${API}/api/admin/tenants/${t.id}/activate`, {
          method: "POST",
          headers: {},
        })
        if (res.status === 401 || res.status === 403) { router.replace("/login"); return }
        if (!res.ok) {
          let msg = "Activate failed"
          try { const b = await res.json(); msg = b?.error || b?.detail || msg } catch {}
          setToast(msg)
          setTimeout(() => setToast(null), 3000)
          return
        }
      }
      setToast(status === "Active" ? "Tenant suspended" : "Tenant activated")
      setTimeout(() => setToast(null), 3000)
      await load()
    } catch (e) {
      console.error(e)
      setToast("Network error")
      setTimeout(() => setToast(null), 3000)
    } finally {
      setSuspendingId(null)
    }
  }

  const openDelete = (t: Tenant) => {
    setDeleteTarget(t)
    setConfirmText("")
    setDeleteError(null)
  }

  const closeDelete = () => {
    if (deleting) return
    setDeleteTarget(null)
    setConfirmText("")
    setDeleteError(null)
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    const token = getToken()
    if (!token) { router.replace("/login"); return }
    if (confirmText !== `DELETE ${deleteTarget.name}`) return
    setDeleting(true)
    setDeleteError(null)
    try {
      const res = await authFetch(`${API}/api/admin/tenants/${deleteTarget.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: confirmText }),
      })
      if (res.status === 401 || res.status === 403) { router.replace("/login"); return }
      if (!res.ok) {
        let msg = "Delete failed"
        try {
          const body = await res.json()
          msg = body?.error || body?.detail || msg
          if (body?.detail) msg = `${msg}: ${body.detail}`
        } catch {}
        setDeleteError(msg)
        return
      }
      const deletedId = deleteTarget.id
      setTenants((prev) => prev.filter((t) => t.id !== deletedId))
      setDeleteTarget(null)
      setConfirmText("")
      setToast("Tenant deleted")
      setTimeout(() => setToast(null), 3000)
      await load()
    } catch (e) {
      console.error(e)
      setDeleteError("Delete failed: network error")
    } finally {
      setDeleting(false)
    }
  }

  const initials = (name: string) => (name || "?").charAt(0).toUpperCase()

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-[#0A0A0A] text-[#F5F3EF] flex items-center justify-center">
        <div className="animate-pulse text-white/60 text-sm">Loading…</div>
      </div>
    )
  }

  return (
    <main className="p-6">
      {toast && (
        <div className="fixed top-4 right-4 z-50 rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-4 py-2 text-sm text-emerald-300">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-white/60 mb-1">Tenants</p>
          <h1 className="text-xl font-medium text-[#F5F3EF]">All tenants</h1>
        </div>
        <div className="flex items-center gap-3">
          <AdminSearchInput
            placeholder="Search by name, slug, or owner email…"
            value={search}
            onChange={setSearch}
          />
          <div className="flex gap-1 rounded-lg bg-[#111827] p-1">
            {["", "free", "starter", "growth", "enterprise"].map((p) => (
              <button
                key={p || "all"}
                onClick={() => setPlanFilter(p)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  planFilter === p
                    ? "bg-[#A78BFA] text-[#0A0A0A]"
                    : "text-white/60 hover:text-[#F5F3EF]"
                }`}
              >
                {p ? p.charAt(0).toUpperCase() + p.slice(1) : "All"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      {tenants.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#0D0D12] p-12 text-center">
          <Search size={24} className="mx-auto mb-3 text-white/60" />
          <p className="text-[13px] text-white/60 mb-1">No tenants match this filter</p>
          <button
            onClick={() => { setSearch(""); setPlanFilter("") }}
            className="text-[11px] text-[#A78BFA] hover:underline"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-white/[0.08] bg-[#0D0D12] overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/[0.06]">
                <th className="px-4 py-3 text-left text-[10px] uppercase tracking-wider text-white/60">Name</th>
                <th className="px-4 py-3 text-left text-[10px] uppercase tracking-wider text-white/60">Plan</th>
                <th className="px-4 py-3 text-left text-[10px] uppercase tracking-wider text-white/60">Owner</th>
                <th className="px-4 py-3 text-left text-[10px] uppercase tracking-wider text-white/60">Created</th>
                <th className="px-4 py-3 text-left text-[10px] uppercase tracking-wider text-white/60">Last scan</th>
                <th className="px-4 py-3 text-left text-[10px] uppercase tracking-wider text-white/60">Status</th>
                <th className="px-4 py-3 text-right text-[10px] uppercase tracking-wider text-white/60">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {tenants.map((t: any) => {
                const status = t.paused_until && new Date(t.paused_until) > new Date() ? "Paused" : "Active"
                return (
                  <tr key={t.id} className="hover:bg-white/[0.03] group">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center shrink-0">
                          <span className="text-[10px] font-medium text-white/60">{initials(t.name)}</span>
                        </div>
                        <div>
                          <p className="text-[13px] text-[#F5F3EF] font-medium">{t.name || "—"}</p>
                          <p className="text-[11px] text-white/60">{t.slug || "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-[11px] text-[#A78BFA] bg-[#A78BFA]/10 px-2 py-0.5 rounded">
                        {t.plan || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[12px] text-white/60">{t.owner_email || "—"}</td>
                    <td className="px-4 py-3 text-[12px] text-white/60">
                      {t.created_at ? new Date(t.created_at).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-4 py-3 text-[12px] text-white/60">
                      {t.last_scan_at ? new Date(t.last_scan_at).toLocaleDateString() : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${status === "Paused" ? "bg-red-400" : "bg-emerald-400"}`} />
                        <span className={`text-[12px] ${status === "Paused" ? "text-red-400" : "text-emerald-400"}`}>
                          {status}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex gap-1 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                        <Link
                          href={`/admin/tenants/detail?id=${t.id}`}
                          className="text-[11px] text-white/60 hover:text-[#F5F3EF] px-2 py-1 rounded hover:bg-white/5"
                          title="View"
                        >
                          View
                        </Link>
                        <button
                          onClick={() => handleSuspend(t)}
                          disabled={suspendingId === t.id}
                          className={`text-[11px] ${status === "Active" ? "text-red-400" : "text-emerald-400"} px-2 py-1 rounded hover:bg-white/5 disabled:opacity-50 flex items-center gap-1`}
                          title={status === "Active" ? "Suspend" : "Activate"}
                        >
                          {suspendingId === t.id && <Loader2 size={10} className="animate-spin" />}
                          {status === "Active" ? "Suspend" : "Activate"}
                        </button>
                        <button
                          onClick={() => openDelete(t)}
                          className="text-[11px] text-red-400 px-2 py-1 rounded hover:bg-white/5"
                          title="Delete"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {/* Pagination */}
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

      {/* Delete modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="w-full max-w-md rounded-xl border border-white/[0.08] bg-[#0D0D12] p-6">
            <h2 className="text-lg font-medium text-[#F5F3EF] mb-2">Delete tenant</h2>
            <p className="text-[13px] text-white/60 mb-4">
              This permanently deletes {deleteTarget.name} and all its scans, findings, questionnaire answers, compliance tasks, trust events, vendors, AI systems, and share links. This cannot be undone.
            </p>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder={`Type DELETE ${deleteTarget.name} to confirm`}
              className="w-full rounded-lg border border-white/[0.08] bg-[#111827] px-3 py-2 text-sm text-[#F5F3EF] mb-2"
              disabled={deleting}
            />
            {deleteError && (
              <p className="text-[12px] text-red-400 mb-3">{deleteError}</p>
            )}
            <div className="flex gap-2 justify-end">
              <button
                onClick={closeDelete}
                disabled={deleting}
                className="text-[12px] text-white/60 hover:text-[#F5F3EF] px-3 py-1.5 rounded border border-white/[0.08] disabled:opacity-30"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={deleting || confirmText !== `DELETE ${deleteTarget.name}`}
                className="text-[12px] bg-red-500/20 text-red-400 hover:bg-red-500/30 px-3 py-1.5 rounded border border-red-500/40 disabled:opacity-30 flex items-center gap-1"
              >
                {deleting && <Loader2 size={12} className="animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
