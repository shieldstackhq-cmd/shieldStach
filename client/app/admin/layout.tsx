"use client"
import { apiBase } from "../../lib/auth-client";

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"

import Sidebar from "../../components/dashboard/Sidebar"
import Topbar from "../../components/dashboard/Topbar"

const API = apiBase()

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const [token, setToken] = useState("")
  const [authChecked, setAuthChecked] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  useEffect(() => {
    const run = async () => {
      try {
        const t = localStorage.getItem("token")
        if (!t) {
          router.replace("/login")
          return
        }
        const res = await fetch(`${API}/api/admin/overview`, {
          headers: { Authorization: `Bearer ${t}` },
        })
        if (res.status === 403 || res.status === 401) {
          localStorage.removeItem("token")
          localStorage.removeItem("superadmin")
          router.replace("/login")
          return
        }
        setToken(t)
        setAuthChecked(true)
      } catch (e) {
        console.error("AdminLayout auth check failed:", e)
        localStorage.removeItem("token")
        localStorage.removeItem("superadmin")
        router.replace("/login")
      }
    }
    run()
  }, [router])

  const logout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("superadmin")
    router.replace("/login")
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen w-full bg-[#0A0A0A] text-[#F5F3EF] flex items-center justify-center">
        <div className="animate-pulse text-white/60 text-sm">Loading…</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen w-full bg-[#0A0A0A] text-[#F5F3EF] flex">
      <Sidebar open={sidebarOpen} onToggle={setSidebarOpen} token={token} logout={logout} />
      <div className={`flex-1 flex flex-col min-h-screen transition-all duration-200 ${sidebarOpen ? "ml-60" : "ml-16"}`}>
        <Topbar token={token} onLogout={logout} />
        <main className="flex-1 min-h-0 pt-6 px-6 overflow-y-auto min-w-0 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  )
}
