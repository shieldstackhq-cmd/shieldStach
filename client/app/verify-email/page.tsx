"use client";

import { apiBase } from "../../lib/auth-client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";

const API = apiBase();

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Missing verification token.");
      return;
    }
    fetch(`${API}/api/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.verified) {
          setStatus("success");
          setMessage("Your email has been verified successfully.");
        } else {
          setStatus("error");
          setMessage(d.error || "Verification failed.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("An error occurred during verification.");
      });
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0B0E14] text-[#F8FAFC]">
      <div className="w-full max-w-md p-6">
        <div className="rounded-xl border border-white/7 bg-[#111827] p-8 text-center">
          {status === "loading" && (
            <>
              <div className="text-3xl mb-3 text-[#64748B]">⏳</div>
              <h2 className="text-lg font-medium text-[#F8FAFC] mb-2">Verifying email…</h2>
            </>
          )}
          {status === "success" && (
            <>
              <div className="text-3xl mb-3 text-[#22C55E]">✓</div>
              <h2 className="text-lg font-medium text-[#F8FAFC] mb-2">Email verified</h2>
              <p className="text-sm text-[#94A3B8] mb-4">{message}</p>
              <a href="/login?verified=1" className="inline-block rounded-lg bg-[#6E56CF] px-4 py-2 text-sm font-medium text-white hover:bg-[#8B74E8]">
                Sign in to continue
              </a>
            </>
          )}
          {status === "error" && (
            <>
              <div className="text-3xl mb-3 text-[#F87171]">✗</div>
              <h2 className="text-lg font-medium text-[#F8FAFC] mb-2">Verification failed</h2>
              <p className="text-sm text-[#94A3B8] mb-4">{message}</p>
              <a href="/login" className="inline-block rounded-lg bg-[#6E56CF] px-4 py-2 text-sm font-medium text-white hover:bg-[#8B74E8]">
                Go to login
              </a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-[#0B0E14] text-[#F8FAFC]">Loading…</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}