"use client";

import { useEffect } from "react";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard render error:", error);
  }, [error]);

  return (
    <div className="min-h-screen w-full bg-[#0B0E14] text-[#F8FAFC] flex items-center justify-center p-6">
      <div className="max-w-md text-center space-y-4">
        <h2 className="text-xl font-semibold">Something went wrong</h2>
        <p className="text-sm text-[#94A3B8] break-words">
          {error?.message || "An unexpected error occurred while rendering this page."}
        </p>
        <button
          onClick={() => reset()}
          className="px-4 py-2 rounded-lg bg-[#6E56CF] text-white text-sm"
        >
          Try again
        </button>
      </div>
    </div>
  );
}