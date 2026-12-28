"use client"

import { useSearchParams } from "next/navigation"
import Link from "next/link"
import ScanDetailClient from "../../components/ScanDetailClient"
import PageHeader from "../../../../components/dashboard/PageHeader"

export default function ScanDetailPage() {
  const params = useSearchParams()
  const id = params.get("id")

  if (!id) {
    return (
      <div>
        <PageHeader
          kicker="SECURITY"
          title="Scan Detail"
          subhead="View scan findings and severity."
        />
        <p className="text-white/60 text-sm">
          No scan selected.
        </p>
        <Link
          href="/dashboard/scans"
          className="text-[#A78BFA] hover:text-[#C4BFD] text-sm"
        >
          ← Back to scans
        </Link>
      </div>
    )
  }

  return <ScanDetailClient id={id} />
}