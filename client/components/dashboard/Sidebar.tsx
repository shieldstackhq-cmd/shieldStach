"use client";

import { apiBase } from "../../lib/auth-client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Radar,
  FileText,
  CheckSquare,
  BadgeCheck,
  Building2,
  BrainCircuit,
  Link2,
  Users,
  CreditCard,
  Settings,
  Shield,
  ChevronLeft,
  ShieldAlert,
  Building2 as BuildingIcon,
  Inbox as InboxIcon,
  LayoutDashboard as AdminDashboard,
  CalendarClock,
  Mail,
} from "lucide-react";

import { useSuperadmin } from "../../lib/useSuperadmin";

const API = apiBase();

const navGroups = [
  {
    title: "OVERVIEW",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    ],
  },
  {
    title: "SECURITY",
    items: [
      { href: "/dashboard/scans", label: "Scans", icon: Radar },
      { href: "/dashboard/schedules", label: "Schedules", icon: CalendarClock },
      { href: "/dashboard/questionnaire", label: "Questionnaire", icon: FileText },
      { href: "/dashboard/compliance", label: "Compliance", icon: CheckSquare },
      { href: "/dashboard/trust", label: "Trust Center", icon: BadgeCheck },
      { href: "/dashboard/vendors", label: "Vendors", icon: Building2 },
      { href: "/dashboard/ai", label: "AI Inventory", icon: BrainCircuit },
    ],
  },
  {
    title: "COLLABORATION",
    items: [
      { href: "/dashboard/share-links", label: "Share Links", icon: Link2 },
      { href: "/dashboard/team", label: "Team", icon: Users },
    ],
  },
  {
    title: "ACCOUNT",
    items: [
      { href: "/dashboard/billing", label: "Billing", icon: CreditCard },
      { href: "/dashboard/security", label: "Security", icon: Shield },
      { href: "/dashboard/settings", label: "Settings", icon: Settings },
    ],
  },
];

export default function Sidebar({
  open,
  onToggle,
  token,
  logout,
}: {
  open: boolean;
  onToggle: (v: boolean) => void;
  token: string;
  logout: () => void;
}) {
  const pathname = usePathname();
  const [guidedMode, setGuidedMode] = useState(false);
  const [tenantName, setTenantName] = useState("My Workspace");
  const { isSuperadmin } = useSuperadmin();

  useEffect(() => {
    if (!token) return;
    fetch(`${API}/api/tenants/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d: any) => {
        setGuidedMode(d.guided_mode === true);
        setTenantName(d?.name || d?.slug || "My Workspace");
      })
      .catch(() => {});
  }, [token]);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  return (
    <aside
      className={`fixed left-0 top-0 z-40 h-screen flex flex-col bg-[#09090B] border-r border-white/[0.08] transition-all duration-200 ${
        open ? "w-60" : "w-16"
      }`}
    >
      <div className="flex items-center justify-between h-14 px-4 py-4 border-b border-white/[0.08] mb-4">
        <Link
          href="/"
          className="font-[var(--font-instrument-serif)] text-xl tracking-tight text-[#FAFAFA] whitespace-nowrap overflow-hidden"
        >
          {open ? (
            <>
              Shield<span className="text-[#A78BFA] italic">X</span>
            </>
          ) : (
            <span className="text-[#A78BFA] italic font-bold">X</span>
          )}
        </Link>
        {open && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111115] border border-[#27272A] text-[11px] text-[#A1A1AA]">
            <Shield size={12} className="text-[#A78BFA]" />
            {tenantName}
          </div>
        )}
        <button
          onClick={() => onToggle(!open)}
          className="flex items-center justify-center w-8 h-8 rounded-lg text-white/60 hover:text-[#FAFAFA] hover:bg-white/5 transition-colors shrink-0 pr-3"
          aria-label={open ? "Collapse sidebar" : "Expand sidebar"}
        >
          <ChevronLeft
            size={16}
            className={`transition-transform ${open ? "" : "rotate-180"}`}
          />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-4 space-y-6">
        {navGroups.map((group) => (
          <div key={group.title}>
            {open ? (
              <p className="px-3 mb-2 text-[10px] uppercase tracking-[0.2em] text-white/60">
                {group.title}
              </p>
            ) : (
              <div className="h-px border-white/[0.08] my-2 mx-2" />
            )}
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                      open ? "" : "justify-center"
                    } ${
                      isActive(item.href)
                        ? "bg-[#7C3AED]/15 text-[#F5F3EF] border-l-2 border-[#7C3AED] transition-border-l-width duration-200"
                        : "text-white/60 hover:text-[#F5F3EF] hover:bg-white/5"
                    }`}
                    title={!open ? item.label : undefined}
                  >
                    <Icon size={18} className="shrink-0" />
                    {open && <span>{item.label}</span>}
                    {open && guidedMode && (
                      <span className="ml-auto text-[10px] uppercase tracking-wider text-[#A78BFA] border border-[#A78BFA]/30 rounded-full px-2 py-0.5">
                        Guided mode
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {/* Platform admin group — only for superadmins */}
        {isSuperadmin && (
          <div>
            {open ? (
              <p className="px-3 mb-2 text-[10px] uppercase tracking-[0.2em] text-white/60">
                PLATFORM
              </p>
            ) : (
              <div className="h-px border-white/[0.08] my-2 mx-2" />
            )}
            <div className="space-y-1">
              {[
                { href: "/admin", label: "Admin Overview", icon: AdminDashboard },
                { href: "/admin/tenants", label: "Tenants", icon: BuildingIcon },
                { href: "/admin/support", label: "Support Queue", icon: InboxIcon },
                { href: "/admin/outreach", label: "Outreach", icon: Mail },
              ].map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin" || pathname === "/admin/"
                    : pathname === item.href || pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                      open ? "" : "justify-center"
                    } ${
                      active
                        ? "bg-[#7C3AED]/15 text-[#F5F3EF] border-l-2 border-[#7C3AED] transition-border-l-width duration-200"
                        : "text-white/60 hover:text-[#F5F3EF] hover:bg-white/5"
                    }`}
                    title={!open ? item.label : undefined}
                  >
                    <Icon size={18} className="shrink-0" />
                    {open && <span>{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>
    </aside>
  );
}