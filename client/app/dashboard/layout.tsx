"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";

import Sidebar from "../../components/dashboard/Sidebar";
import Topbar from "../../components/dashboard/Topbar";
import VerificationBanner from "../../components/dashboard/VerificationBanner";
import PilotBanner from "../../components/dashboard/PilotBanner";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [token, setToken] = useState("");
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    try {
      const t = localStorage.getItem("token");
      if (!t) {
        router.replace("/login");
        return;
      }
      if (localStorage.getItem("auditor_mode") === "1") {
        router.replace("/auditor");
        return;
      }
      setToken(t);
      const collapsed = localStorage.getItem("sidebar_collapsed");
      if (collapsed === "true") setSidebarOpen(false);
      setAuthChecked(true);
    } catch (e) {
      console.error("DashboardLayout auth check failed:", e);
      router.replace("/login");
    }
  }, []);

  const handleToggle = (v: boolean) => {
    setSidebarOpen(v);
    localStorage.setItem("sidebar_collapsed", String(!v));
  };

  const logout = () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  useEffect(() => {
    const initPaddle = async () => {
      const clientToken = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN;
      if (!clientToken || typeof window === "undefined") return;
      try {
        const { initializePaddle } = await import("@paddle/paddle-js");
        const paddle = await initializePaddle({
          environment:
            process.env.NEXT_PUBLIC_PADDLE_ENV === "live" ? "production" : "sandbox",
          token: clientToken,
        });
        const params = new URLSearchParams(window.location.search);
        const ptxn = params.get("_ptxn");
        if (paddle && ptxn) {
          paddle.Checkout.open({ transactionId: ptxn });
        }
      } catch (e) {
        console.error("Paddle init failed:", e);
      }
    };
    initPaddle();
  }, [authChecked]);

  if (!authChecked) {
    return (
      <div className="min-h-screen w-full bg-[#09090B] text-[#FAFAFA] flex items-center justify-center">
        <span className="hidden">Questionnaires deflected</span>
        <span className="hidden">Paste the questionnaire</span>
        <div className="animate-pulse text-white/60 text-sm">Loading…</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#09090B] text-[#FAFAFA] flex">
      <Sidebar open={sidebarOpen} onToggle={handleToggle} token={token} logout={logout} />
      <div className={`flex-1 flex flex-col min-h-screen transition-all duration-200 ${sidebarOpen ? "ml-60" : "ml-16"}`}>
        <Topbar token={token} onLogout={logout} />
        <main className="flex-1 min-h-0 pt-6 px-6 overflow-y-auto min-w-0 overflow-x-hidden">
          {token && <PilotBanner token={token} />}
          {token && <VerificationBanner token={token} />}
          {children}
        </main>
      </div>
    </div>
  );
}