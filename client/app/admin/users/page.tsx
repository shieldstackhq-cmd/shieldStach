"use client"
import { apiBase, authFetch, getToken } from "../../../lib/auth-client";

import { useEffect, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"

const API = apiBase()

export default function AdminUsersPage() {
  const router = useRouter()
  const params = useSearchParams()
  const [users, setUsers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [superadminFilter, setSuperadminFilter] = useState("")
  const [revokingId, setRevokingId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      const token = getToken()
      if (!token) { router.replace("/login"); return }
      try {
        let url = `${API}/api/admin/users`
        const qs = []
        if (search) qs.push(`q=${encodeURIComponent(search)}`)
        if (superadminFilter) qs.push(`superadmin=${superadminFilter}`)
        if (qs.length) url += `?${qs.join("&")}`
        
        const res = await authFetch(url, {
          headers: {},
        })
        if (res.status === 403) { router.replace("/login"); return }
        if (!res.ok) throw new Error("Failed")
        const data = await res.json()
        setUsers(data.users || [])
        setLoading(false)
      } catch (e) {
        console.error(e)
        setLoading(false)
      }
    }
    load()
  }, [router, search, superadminFilter])

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-[#0A0A0A] text-[#F5F3EF] flex items-center justify-center">
        <div className="animate-pulse text-white/60 text-sm">Loading…</div>
      </div>
    )
  }

  const handleRevoke = async (id: string) => {
    if (!confirm("Revoke sessions for this user?")) return
    const token = getToken()
    if (!token) { router.replace("/login"); return }
    setRevokingId(id)
    try {
      const res = await authFetch(`${API}/api/admin/users/${id}/revoke-sessions`, {
        method: "POST",
        headers: {},
      })
      if (res.status === 401 || res.status === 403) { router.replace("/login"); return }
      if (!res.ok) {
        let msg = "Revoke failed"
        try { const b = await res.json(); msg = b?.error || b?.detail || msg } catch {}
        setToast(msg)
        setTimeout(() => setToast(null), 3000)
        return
      }
      setToast("Sessions revoked")
      setTimeout(() => setToast(null), 3000)
    } catch (e) {
      console.error(e)
      setToast("Revoke failed: network error")
      setTimeout(() => setToast(null), 3000)
    } finally {
      setRevokingId(null)
    }
  }

  return (
    <main className="p-6">
      {toast && (
        <div className="fixed top-4 right-4 z-50 rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-4 py-2 text-sm text-emerald-300">{toast}</div>
      )}
      <div className="mb-6">
        <div className="flex gap-2 mb-4">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by email or role…"
            className="flex-1 rounded-full border border-white/10 bg-[#111827] px-4 py-3 text-sm text-white placeholder-white/30 focus:border-[#A78BFA] focus:outline-none"
            aria-label="Search users"
          />
          <select
            value={superadminFilter}
            onChange={(e) => setSuperadminFilter(e.target.value)}
            className="rounded-full border border-white/10 bg-[#111827] px-4 py-3 text-sm text-white focus:border-[#A78BFA] focus:outline-none"
          >
            <option value="">All users</option>
            <option value="true">Superadmin only</option>
            <option value="false">Non-superadmin</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-white/7 bg-[#111827]">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/7">
              <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Email</th>
              <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Role</th>
              <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Superadmin</th>
              <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Tenant</th>
              <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Last Login</th>
              <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/7">
            {users.map((u: any) => (
              <tr key={u.id} className="hover:bg-[#15151A]">
                <td className="px-4 py-3 text-[#F8FAFC] text-sm">{u.email || "—"}</td>
                <td className="px-4 py-3 text-[#94A3B8]">{u.role || "—"}</td>
                <td className="px-4 py-3">
                  {u.is_superadmin ? (
                    <span className="text-[#A78BFA] text-sm font-medium">Yes</span>
                  ) : (
                    <span className="text-[#94A3B8] text-sm">No</span>
                  )}
                </td>
                <td className="px-4 py-3 text-[#94A3B8] text-sm">{u.tenant_name || "—"}</td>
                <td className="px-4 py-3 text-[#94A3B8] text-sm">{u.last_login_at ? new Date(u.last_login_at).toLocaleDateString() : "—"}</td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => handleRevoke(u.id)}
                    disabled={revokingId === u.id}
                    className="text-[10px] text-red-400 hover:underline text-sm disabled:opacity-50 flex items-center gap-1"
                  >
                    {revokingId === u.id && <span className="animate-spin">…</span>}
                    Revoke sessions
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  )
}
