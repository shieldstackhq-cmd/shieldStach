"use client"

import { useState, useRef } from "react"
import { useSearchParams, useRouter } from "next/navigation"

export interface AdminSearchInputProps {
  placeholder?: string
  onChange: (q: string) => void
  value?: string
  disabled?: boolean
}

export default function AdminSearchInput({
  placeholder = "Search tenants, users, audits…",
  onChange,
  value = "",
  disabled = false,
}: AdminSearchInputProps) {
  const [local, setLocal] = useState(value)
  const [prevValue, setPrevValue] = useState(value)
  const router = useRouter()
  const searchParams = useSearchParams()
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  if (value !== prevValue) {
    setPrevValue(value)
    setLocal(value)
  }

  const handleChange = (v: string) => {
    setLocal(v)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      onChange(v)
      // update URL query param ?q=
      const params = new URLSearchParams(searchParams?.toString() || "")
      if (v) params.set("q", v)
      else params.delete("q")
      router.replace(`?${params.toString()}`)
    }, 250)
  }

  return (
    <div className="relative w-full min-w-[240px] rounded-full bg-[#0D0D12] border border-white/[0.08] px-3 py-2 flex items-center gap-2">
      <input
        type="text"
        placeholder={placeholder}
        value={local}
        onChange={(e) => handleChange(e.target.value)}
        disabled={disabled}
        className="w-full bg-transparent outline-none text-sm text-white placeholder-white/30"
        aria-label={placeholder}
      />
      <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-white/[0.08] text-[10px] text-white/60 bg-white/[0.03]">
        ⌘K
      </kbd>
      {local && (
        <button
          type="button"
          className="text-white/60 hover:text-white/60"
          onClick={() => handleChange("")}
          aria-label="Clear search"
        >
          ×
        </button>
      )}
    </div>
  )
}
