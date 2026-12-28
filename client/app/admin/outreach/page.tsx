"use client"
import { apiBase, authFetch, getToken } from "../../../lib/auth-client";

import { useCallback, useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import {
  Mail,
  MessageSquare,
  Rocket,
  DollarSign,
  XCircle,
  Plus,
  Trash2,
  Loader2,
} from "lucide-react"

import AdminKpiCard from "../components/AdminKpiCard"

const API = apiBase()

type Stage = "contacted" | "replied" | "pilot" | "paying" | "lost"

type Prospect = {
  id: string
  email: string
  company: string | null
  founder_name: string | null
  source: string | null
  stage: Stage
  notes: string | null
  replied_at: string | null
  pilot_started_at: string | null
  became_paying_at: string | null
  lost_at: string | null
  created_at: string | null
  updated_at: string | null
}

type Counts = Record<Stage, number>

const STAGES: Stage[] = ["contacted", "replied", "pilot", "paying", "lost"]

const STAGE_BADGE: Record<Stage, string> = {
  contacted: "bg-white/5 text-white/70 border-white/10",
  replied: "bg-amber-500/10 text-amber-400 border-amber-500/20",
  pilot: "bg-[#A78BFA]/10 text-[#A78BFA] border-[#A78BFA]/20",
  paying: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  lost: "bg-red-500/10 text-red-400 border-red-500/20",
}

const EMPTY_COUNTS: Counts = { contacted: 0, replied: 0, pilot: 0, paying: 0, lost: 0 }

function formatDate(value: string | null): string {
  if (!value) return "—"
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleDateString()
}

export default function AdminOutreachPage() {
  const router = useRouter()
  const [prospects, setProspects] = useState<Prospect[]>([])
  const [counts, setCounts] = useState<Counts>(EMPTY_COUNTS)
  const [loading, setLoading] = useState(true)
  const [stageFilter, setStageFilter] = useState<"" | Stage>("")
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [toast, setToast] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const [showAdd, setShowAdd] = useState(false)
  const [newEmail, setNewEmail] = useState("")
  const [newCompany, setNewCompany] = useState("")
  const [newFounder, setNewFounder] = useState("")
  const [newNotes, setNewNotes] = useState("")
  const [addError, setAddError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250)
    return () => clearTimeout(timer)
  }, [search])

  const flash = (message: string) => {
    setToast(message)
    setTimeout(() => setToast(null), 3000)
  }

  const load = useCallback(async () => {
    const token = getToken()
    if (!token) { router.replace("/login"); return }
    try {
      const qs = new URLSearchParams()
      if (stageFilter) qs.set("stage", stageFilter)
      if (debouncedSearch) qs.set("q", debouncedSearch)
      const url = `${API}/api/admin/outreach${qs.toString() ? `?${qs.toString()}` : ""}`
      const res = await authFetch(url, { headers: {} })
      if (res.status === 401 || res.status === 403) { router.replace("/login"); return }
      if (!res.ok) throw new Error("Failed to load outreach")
      const data = await res.json()
      setProspects(data.prospects || [])
      setCounts({ ...EMPTY_COUNTS, ...(data.counts || {}) })
    } catch (e) {
      console.error(e)
      flash("Could not load outreach prospects")
    } finally {
      setLoading(false)
    }
  }, [router, stageFilter, debouncedSearch])

  useEffect(() => {
    load()
  }, [load])

  const changeStage = async (id: string, stage: Stage) => {
    setBusyId(id)
    try {
      const res = await authFetch(`${API}/api/admin/outreach/${id}`, {
        method: "PATCH",
        headers: {},
        body: JSON.stringify({ stage }),
      })
      if (res.status === 401 || res.status === 403) { router.replace("/login"); return }
      if (!res.ok) {
        flash("Stage update failed")
        return
      }
      await load()
      flash("Stage updated")
    } catch (e) {
      console.error(e)
      flash("Stage update failed")
    } finally {
      setBusyId(null)
    }
  }

  const removeProspect = async (id: string, email: string) => {
    if (!confirm(`Delete prospect ${email}?`)) return
    setBusyId(id)
    try {
      const res = await authFetch(`${API}/api/admin/outreach/${id}`, {
        method: "DELETE",
        headers: {},
      })
      if (res.status === 401 || res.status === 403) { router.replace("/login"); return }
      if (!res.ok) {
        flash("Delete failed")
        return
      }
      await load()
      flash("Prospect deleted")
    } catch (e) {
      console.error(e)
      flash("Delete failed")
    } finally {
      setBusyId(null)
    }
  }

  const addProspect = async (e: React.FormEvent) => {
    e.preventDefault()
    setAddError(null)
    if (!newEmail.trim()) {
      setAddError("Email is required")
      return
    }
    setAdding(true)
    try {
      const res = await authFetch(`${API}/api/admin/outreach`, {
        method: "POST",
        headers: {},
        body: JSON.stringify({
          email: newEmail.trim(),
          company: newCompany.trim() || undefined,
          founder_name: newFounder.trim() || undefined,
          notes: newNotes.trim() || undefined,
        }),
      })
      if (res.status === 401 || res.status === 403) { router.replace("/login"); return }
      if (res.status === 409) {
        setAddError("This email already exists")
        return
      }
      if (!res.ok) {
        setAddError("Could not add prospect")
        return
      }
      setShowAdd(false)
      setNewEmail("")
      setNewCompany("")
      setNewFounder("")
      setNewNotes("")
      await load()
      flash("Prospect added")
    } catch (err) {
      console.error(err)
      setAddError("Could not add prospect")
    } finally {
      setAdding(false)
    }
  }

  return (
    <main className="p-6">
      {toast && (
        <div className="fixed top-4 right-4 z-50 rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-4 py-2 text-sm text-emerald-300">
          {toast}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-xl font-medium text-[#F5F3EF]">Outreach</h1>
          <p className="text-[12px] text-white/60">Cold-email prospects and funnel stages</p>
        </div>
        <button
          onClick={() => { setAddError(null); setShowAdd(true) }}
          className="inline-flex items-center gap-2 rounded-lg bg-[#A78BFA] px-4 py-2 text-sm font-medium text-[#0A0A0A] hover:bg-[#B9A1FB]"
        >
          <Plus size={16} />
          Add prospect
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <AdminKpiCard label="Contacted" value={counts.contacted} icon={Mail} iconTint="bg-white/5" iconColor="text-white/60" sparklineNote="no trend data yet" />
        <AdminKpiCard label="Replied" value={counts.replied} icon={MessageSquare} iconTint="bg-amber-500/10" iconColor="text-amber-400" sparklineNote="no trend data yet" />
        <AdminKpiCard label="Pilot" value={counts.pilot} icon={Rocket} sparklineNote="no trend data yet" />
        <AdminKpiCard label="Paying" value={counts.paying} icon={DollarSign} iconTint="bg-emerald-500/10" iconColor="text-emerald-400" sparklineNote="no trend data yet" />
        <AdminKpiCard label="Lost" value={counts.lost} icon={XCircle} iconTint="bg-red-500/10" iconColor="text-red-400" sparklineNote="no trend data yet" />
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by email or company…"
          aria-label="Search outreach prospects"
          className="flex-1 min-w-[240px] rounded-full border border-white/10 bg-[#111827] px-4 py-3 text-sm text-white placeholder-white/30 focus:border-[#A78BFA] focus:outline-none"
        />
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value as "" | Stage)}
          aria-label="Filter by stage"
          className="rounded-full border border-white/10 bg-[#111827] px-4 py-3 text-sm text-white focus:border-[#A78BFA] focus:outline-none"
        >
          <option value="">All stages</option>
          {STAGES.map((s) => (
            <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-white/60 py-10">
          <Loader2 size={16} className="animate-spin" /> Loading…
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#111827]">
          <table className="w-full">
            <thead>
              <tr className="border-b border-white/10">
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Email</th>
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Company</th>
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Founder</th>
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Stage</th>
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Replied at</th>
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Pilot started</th>
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Paying at</th>
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Notes</th>
                <th className="px-4 py-3 text-left text-[11px] uppercase tracking-wider text-[#64748B] font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {prospects.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-8 text-center text-sm text-white/60">No prospects found</td>
                </tr>
              ) : prospects.map((p) => (
                <tr key={p.id} className="hover:bg-[#15151A]">
                  <td className="px-4 py-3 text-[#F8FAFC] text-sm whitespace-nowrap">{p.email}</td>
                  <td className="px-4 py-3 text-[#94A3B8] text-sm">{p.company || "—"}</td>
                  <td className="px-4 py-3 text-[#94A3B8] text-sm">{p.founder_name || "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${STAGE_BADGE[p.stage]}`}>
                      {p.stage}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-[#94A3B8] text-sm whitespace-nowrap">{formatDate(p.replied_at)}</td>
                  <td className="px-4 py-3 text-[#94A3B8] text-sm whitespace-nowrap">{formatDate(p.pilot_started_at)}</td>
                  <td className="px-4 py-3 text-[#94A3B8] text-sm whitespace-nowrap">{formatDate(p.became_paying_at)}</td>
                  <td className="px-4 py-3 text-[#94A3B8] text-sm max-w-[220px] truncate" title={p.notes || ""}>{p.notes || "—"}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <select
                        value={p.stage}
                        disabled={busyId === p.id}
                        onChange={(e) => changeStage(p.id, e.target.value as Stage)}
                        aria-label={`Change stage for ${p.email}`}
                        className="rounded-md border border-white/10 bg-[#0D0D12] px-2 py-1 text-xs text-white focus:border-[#A78BFA] focus:outline-none disabled:opacity-50"
                      >
                        {STAGES.map((s) => (
                          <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                        ))}
                      </select>
                      <button
                        onClick={() => removeProspect(p.id, p.email)}
                        disabled={busyId === p.id}
                        aria-label={`Delete ${p.email}`}
                        className="text-red-400 hover:text-red-300 disabled:opacity-50"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-xl border border-white/10 bg-[#0D0D12] p-5">
            <h2 className="text-base font-medium text-[#F5F3EF] mb-4">Add prospect</h2>
            <form onSubmit={addProspect} className="space-y-3">
              <div>
                <label htmlFor="outreach-email" className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Email</label>
                <input
                  id="outreach-email"
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-2 text-sm text-white focus:border-[#A78BFA] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="outreach-company" className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Company</label>
                <input
                  id="outreach-company"
                  type="text"
                  value={newCompany}
                  onChange={(e) => setNewCompany(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-2 text-sm text-white focus:border-[#A78BFA] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="outreach-founder" className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Founder name</label>
                <input
                  id="outreach-founder"
                  type="text"
                  value={newFounder}
                  onChange={(e) => setNewFounder(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-2 text-sm text-white focus:border-[#A78BFA] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="outreach-notes" className="block text-[11px] uppercase tracking-wider text-white/60 mb-1">Notes</label>
                <textarea
                  id="outreach-notes"
                  rows={3}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-[#111827] px-3 py-2 text-sm text-white focus:border-[#A78BFA] focus:outline-none"
                />
              </div>
              {addError && <p className="text-sm text-red-400">{addError}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white/70 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="rounded-lg bg-[#A78BFA] px-4 py-2 text-sm font-medium text-[#0A0A0A] hover:bg-[#B9A1FB] disabled:opacity-50"
                >
                  {adding ? "Adding…" : "Add prospect"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}
