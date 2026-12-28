"use client";

import Image from "next/image";
import Link from "next/link";
import { Nav } from "../../components/Nav";
import { Footer } from "../../components/Footer";

export default function SecurityPage() {
  return (
    <main className="min-h-screen w-full bg-[#0A0A0A]">
      <div className="grid gap-2 p-2">
        <section className="rounded-[30px] bg-[#0D0D12] px-5 pb-8 pt-3 text-white sm:px-8 sm:pb-10">
          <Nav />

          <div className="pt-8">
            <p className="mb-4 text-[11px] uppercase tracking-[0.2em] text-[#A78BFA]">
              SECURITY
            </p>
            <h1 className="mb-6 font-display text-[clamp(2.4rem,4.5vw,4rem)] leading-[1.0] tracking-[-0.02em]">
              Security is our baseline.
            </h1>
            <p className="mb-6 max-w-[60ch] text-[16px] leading-relaxed text-white/60">
              ShieldX is built with tenant isolation, transport encryption, and role-based access controls.

            <p className="mt-4 text-sm text-white/60">Auth hardening (December 2026):</p>
            <ul className="list-disc list-inside space-y-1 text-sm text-white/70">
              <li>MFA (TOTP) available on all plans; WebAuthn not yet built.</li>
              <li>Email verification requires Resend configured.</li>
              <li>Login sessions are rotatable and revocable.</li>
            </ul>
            </p>

            <p className="mb-8 max-w-[70ch] rounded-[22px] border border-white/10 bg-[#14141A] p-5 text-[14px] leading-relaxed text-white/75">
              ShieldX is pre-audit. We do not claim SOC 2 attestation, HIPAA compliance, or ISO 27001 certification for ShieldX itself. We provide checklists and scan evidence to help customers prepare.
            </p>

            <div className="relative mb-10 h-[220px] w-full overflow-hidden rounded-[22px] border border-white/10 bg-[#0A0A0A] sm:h-[300px]">
              <Image
                src="/images/security.webp"
                alt="Encrypted data vault with a luminous lock core"
                fill
                sizes="100vw"
                className="object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D0D12]/60 via-transparent to-transparent" />
            </div>

            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              <div className="min-h-[200px] rounded-[22px] bg-[#14141A] p-6 sm:p-8">
                <h2 className="mb-3 text-[20px] font-medium text-[#A78BFA]">Data isolation</h2>
                <p className="text-[15px] leading-relaxed text-white/60">
                  Every SQL query is required to filter tenant_id from the JWT; a guard throws if tenantId is missing.
                </p>
              </div>
              <div className="min-h-[200px] rounded-[22px] bg-[#14141A] p-6 sm:p-8">
                <h2 className="mb-3 text-[20px] font-medium text-[#A78BFA]">Encryption</h2>
                <p className="text-[15px] leading-relaxed text-white/60">
                  Data is encrypted in transit (TLS) and at rest by Neon Postgres. ShieldX does not use customer-managed keys today.
                </p>
              </div>
              <div className="min-h-[200px] rounded-[22px] bg-[#14141A] p-6 sm:p-8">
                <h2 className="mb-3 text-[20px] font-medium text-[#A78BFA]">Access controls</h2>
                <p className="text-[15px] leading-relaxed text-white/60">
                  Password hashes use bcrypt. Sessions are signed JWTs pinned to HS256. Role is stored on the user record.
                </p>
              </div>
              <div className="min-h-[200px] rounded-[22px] bg-[#14141A] p-6 sm:p-8">
                <h2 className="mb-3 text-[20px] font-medium text-[#A78BFA]">Compliance</h2>
                <p className="text-[15px] leading-relaxed text-white/60">
                  SOC 2 readiness checklist (ShieldX is not itself SOC 2 attested). HIPAA readiness checklist; the customer remains responsible for their own compliance.
                </p>
              </div>
            </div>

            <p className="mt-8 max-w-[70ch] text-[13px] leading-relaxed text-white/60">
              Scans are automated checks and do not constitute a penetration test or a complete security assessment.
            </p>
          </div>

            <section className="rounded-2xl border border-white/[0.08] bg-[#0D0D12] p-6" aria-label="We test ourselves too">
              <span className="sr-only">We test ourselves too</span>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#A78BFA]">SELF-PENTEST</p>
              <h2 className="font-display text-[clamp(1.5rem,3vw,2rem)] text-[#F5F3EF] mt-2">We pentested ShieldX and published the findings.</h2>
              <p className="text-white/60 text-[15px] mt-2">73 attacks against our own production stack. 9 findings. All fixed. <Link href="/security/pentest" className="text-[#A78BFA] hover:text-[#C4B5FD] underline">See the report →</Link></p>
            </section>

            <section className="mt-8 rounded-[22px] bg-[#14141A] p-6" aria-label="Auditor access">
              <h2 className="mb-3 text-[20px] font-medium text-[#A78BFA]">Auditor access</h2>
              <p className="text-[15px] leading-relaxed text-white/60">
                Invite an auditor to a read-only room. 90 days. Scoped to your tenant. Revokable.
              </p>
            </section>

                      <div className="mt-8 rounded-[22px] bg-[#14141A] p-6">
            <h2 className="mb-4 text-[20px] font-medium text-[#A78BFA]">AI Inventory v1</h2>
            <p className="mb-3 text-[14px] leading-relaxed text-white/60">
              AI Inventory v1 lets you record which AI providers and models your team uses, what data classes they process, whether a human reviews their outputs, and what permissions any agent has. It does not assess the model itself, prompt injection risk, or provider security.
            </p>
          </div>

        </section>
      </div>
      <Footer />
    </main>
  );
}
