"use client";

import { useState } from "react";
import PageHeader from "../../../components/dashboard/PageHeader";
import { getToken } from "../../../lib/auth-client";
import SchedulesCard from "../components/SchedulesCard";

export default function SchedulesPage() {
  const [token] = useState(() => getToken() || "");

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="SECURITY"
        title="Scheduled scans"
        subhead="Run continuous OWASP checks and see what changed since the last scan."
      />
      <SchedulesCard token={token} />
    </div>
  );
}
