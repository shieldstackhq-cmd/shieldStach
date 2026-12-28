"use client";

import { apiBase, authFetch, getToken } from "../../../lib/auth-client";

import { useState, useEffect } from "react";
import Badge from "../../../components/dashboard/Badge";

const API = apiBase();

export default function TrustCenterPage() {
  const [token, setToken] = useState("");
  const [slug, setSlug] = useState("");
  const [published, setPublished] = useState(false);
  const [nda, setNda] = useState(false);
  const [ndaTip, setNdaTip] = useState(false);
  const [sections, setSections] = useState({
    score: true,
    owasp: true,
    compliance: true,
    faq: true,
    vendors: false,
  });
  const toggle = (k: keyof typeof sections) => setSections((s) => ({ ...s, [k]: !s[k] }));

  useEffect(() => {
    try { setToken(getToken() || ""); } catch {}
  }, []);

  useEffect(() => {
    if (!token) return;
    authFetch(`${API}/api/tenants/me`, { headers: {} })
      .then((r) => r.json())
      .then((d) => {
        setSlug(d?.slug || "");
        setPublished(d?.public_trust === true);
      })
      .catch(() => {});
  }, [token]);

  const publish = async () => {
    const next = !published;
    try {
      await authFetch(`${API}/api/tenants/me`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ public_trust: next }),
      });
      setPublished(next);
    } catch {}
  };

  const publicUrl = slug ? `https://shieldex.dev/trust?tenant=${slug}` : "https://shieldex.dev";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA] mb-2">Security</p>
        <h1 className="text-[clamp(2rem,4vw,3rem)] font-semibold tracking-[-0.02em] text-[#FAFAFA] leading-[1.05] mb-2">Trust Center</h1>
      </div>

      {/* Top bar */}
      <div className="bg-[#111115] border border-[#27272A] rounded-lg p-4 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-[#A1A1AA]">Public URL</span>
          <code className="font-mono text-[12px] text-[#FAFAFA] bg-[#09090B] border border-[#27272A] rounded px-2 py-1">{publicUrl}</code>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => { navigator.clipboard.writeText(publicUrl); }}
            className="px-3 py-1.5 rounded-lg bg-[#111115] text-[#FAFAFA] text-[12px] border border-[#27272A] hover:border-[#7C3AED] transition-colors"
          >
            Copy Public Link
          </button>
          <button
            onClick={publish}
            className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors ${
              published ? "bg-[#10B981] text-white border-[#10B981]" : "bg-[#111115] text-[#A1A1AA] border-[#27272A]"
            }`}
          >
            {published ? "Published" : "Publish"}
          </button>
          <div className="relative">
            <button
              onClick={() => { setNdaTip(true); setTimeout(() => setNdaTip(false), 2000); }}
              className="px-3 py-1.5 rounded-lg text-[12px] font-medium border bg-[#111115] text-[#A1A1AA] border-[#27272A] cursor-not-allowed"
              title="NDA Gate coming soon"
            >
              NDA Gate {nda ? "On" : "Off"}
            </button>
            {ndaTip && (
              <span className="absolute top-full mt-1 left-0 text-[11px] text-[#A1A1AA] bg-[#18181F] border border-[#27272A] rounded px-2 py-1 whitespace-nowrap">
                Coming soon
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left: visibility controls */}
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-4">Section Visibility</p>
          <div className="space-y-3">
            {[
              { key: "score", label: "Live Trust Score" },
              { key: "owasp", label: "OWASP Scan Summary" },
              { key: "compliance", label: "Compliance Framework Progress" },
              { key: "faq", label: "Approved FAQ Answers" },
              { key: "vendors", label: "Subprocessors / Vendors" },
            ].map((s) => (
              <div key={s.key} className="flex items-center justify-between py-2 border-b border-[#27272A] last:border-0">
                <span className="text-[13px] text-[#FAFAFA]">{s.label}</span>
                <button
                  onClick={() => toggle(s.key as keyof typeof sections)}
                  className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors ${
                    sections[s.key as keyof typeof sections] ? "bg-[#7C3AED]" : "bg-[#27272A]"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white transition-transform mt-0.5 ${
                      sections[s.key as keyof typeof sections] ? "translate-x-4 ml-0.5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Right: preview frame */}
        <div className="bg-[#111115] border border-[#27272A] rounded-lg p-5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A1A1AA] mb-4">Buyer Preview</p>
          <div className="bg-[#09090B] border border-[#27272A] rounded-lg p-4 scale-95 origin-top">
            <p className="text-[12px] text-[#FAFAFA] font-medium mb-2">ShieldX Trust Center</p>
            <div className="space-y-2 text-[11px] text-[#A1A1AA]">
              {sections.score && <div className="p-2 bg-[#111115] border border-[#27272A] rounded">Trust Score: 0%</div>}
              {sections.owasp && <div className="p-2 bg-[#111115] border border-[#27272A] rounded">OWASP Scan Summary</div>}
              {sections.compliance && <div className="p-2 bg-[#111115] border border-[#27272A] rounded">Compliance Progress</div>}
              {sections.faq && <div className="p-2 bg-[#111115] border border-[#27272A] rounded">Approved FAQ Answers</div>}
              {sections.vendors && <div className="p-2 bg-[#111115] border border-[#27272A] rounded">Subprocessors / Vendors</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
