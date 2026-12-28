"use client";

import { Reveal } from "./Reveal";

const findings = [
  {
    id: "A01",
    title: "Exposed admin endpoint",
    target: "target.com/admin",
    severity: "CRITICAL",
    fix: "Restrict endpoint with auth middleware and return 403 for unauthorized.",
    color: "text-red-400",
  },
  {
    id: "A03",
    title: "SQL injection reflected",
    target: "demo.owasp-juice.shop/rest/products/search?q=...",
    severity: "HIGH",
    fix: "Use parameterized queries and output encoding.",
    color: "text-orange-400",
  },
  {
    id: "A05",
    title: "Missing security headers",
    target: "demo.owasp-juice.shop",
    severity: "MEDIUM",
    fix: "Add CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy.",
    color: "text-amber-400",
  },
];

const severityClasses: Record<string, string> = {
  CRITICAL: "bg-red-500/15 text-red-400 border-red-500/30",
  HIGH: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  MEDIUM: "bg-amber-500/15 text-amber-400 border-amber-500/30",
};

export function Work() {
  return (
    <section id="questionnaire" className="grid gap-2">
      <div className="flex flex-col gap-6 rounded-[30px] bg-[#F5F3EF] p-6 text-[#0A0A0A] sm:p-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="mb-4 text-[12px] uppercase tracking-[0.25em] text-black/55">
            Evidence
          </p>
          <h2 className="font-display text-[clamp(2.5rem,5vw,5rem)] leading-[1.0] tracking-[-0.03em]">
            What a ShieldX
            <br />
            scan returns.
          </h2>
        </div>
        <p className="max-w-[40ch] text-[13px] leading-relaxed text-black/55">
          Scans are automated checks and do not constitute a penetration test or a complete security assessment.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
        {findings.map((f, i) => (
          <Reveal key={f.id} delay={i * 100} className="h-full">
            <div className="flex h-full min-h-[340px] flex-col rounded-[30px] bg-[#0D0D12] p-6 text-white">
              <div className="mb-6 flex items-center justify-between gap-3">
                <span className="min-w-0 flex-1 truncate text-xs uppercase tracking-widest text-white/60">
                  {f.id} — {f.target}
                </span>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${severityClasses[f.severity]}`}
                >
                  {f.severity}
                </span>
              </div>

              <h3 className={`mb-4 text-xl font-medium ${f.color}`}>{f.title}</h3>

              <div className="relative overflow-x-auto rounded-2xl bg-[#050508] p-4 font-mono text-[11px] leading-[1.6] text-[#F5F3EF]">
                <div className="absolute left-3 top-3 flex space-x-1">
                  <div className="h-2 w-2 rounded-full bg-red-500" />
                  <div className="h-2 w-2 rounded-full bg-yellow-500" />
                  <div className="h-2 w-2 rounded-full bg-green-500" />
                </div>
                <div className="ml-6 mt-4">
                  <span className="text-[#A1A1AA]">{"{"}</span>
                  <br />
                  <span className="text-[#A78BFA]">&quot;severity&quot;</span>
                  <span className="text-[#A1A1AA]">:</span>{" "}
                  <span className="text-[#67E8F9]">&quot;{f.severity.toLowerCase()}&quot;</span>
                  <span className="text-[#A1A1AA]">,</span>
                  <br />
                  <span className="text-[#A78BFA]">&quot;owasp_category&quot;</span>
                  <span className="text-[#A1A1AA]">:</span>{" "}
                  <span className="text-[#67E8F9]">&quot;{f.id}&quot;</span>
                  <span className="text-[#A1A1AA]">,</span>
                  <br />
                  <span className="text-[#A78BFA]">&quot;endpoint&quot;</span>
                  <span className="text-[#A1A1AA]">:</span>{" "}
                  <span className="text-[#67E8F9]">&quot;https://{f.target}&quot;</span>
                  <span className="text-[#A1A1AA]">,</span>
                  <br />
                  <span className="text-[#A78BFA]">&quot;fix_suggestion&quot;</span>
                  <span className="text-[#A1A1AA]">:</span>{" "}
                  <span className="text-[#67E8F9]">&quot;{f.fix}&quot;</span>
                  <br />
                  <span className="text-[#A1A1AA]">{"}"}</span>
                </div>
              </div>

              <p className="mt-4 text-[13px] leading-relaxed text-white/60">
                {f.fix}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}