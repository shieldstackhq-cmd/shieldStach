"use client";

import { Nav } from "../../components/Nav";
import { Footer } from "../../components/Footer";

export default function TermsPage() {
  return (
    <main className="bg-[#0A0A0A] min-h-screen text-[#F5F3EF]">
      <Nav />

      <div className="container max-w-[800px] mx-auto px-6 py-24">
        <p className="uppercase text-[11px] tracking-[0.2em] text-[#A78BFA]">
          LEGAL
        </p>
        <h1 className="mt-6 font-display text-[clamp(2rem,4vw,3rem)] text-[#F5F3EF]">
          Terms of Service
        </h1>
        <p className="mt-2 text-white/60 text-[13px]">
          Last updated: December 20, 2026
        </p>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">1. Service</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            ShieldX provides a security readiness dashboard: automated fetch-based OWASP checks, template-based questionnaire answers, compliance task tracking, and trust score computation. It is not a penetration test, not an audit, and not a certification. ShieldX is a software-as-a-service platform delivered via web browser and API. We may update, modify, or discontinue features at any time with reasonable notice.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">2. Accounts</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            You are responsible for your login credentials and for the target URLs you scan. You confirm you have permission to scan each target URL you submit. You must be at least 18 years old to create an account. You are responsible for all activity that occurs under your account. You must notify us immediately of any unauthorized use of your account. One account per tenant. We reserve the right to suspend accounts that violate these terms.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">3. Plans and billing</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            Free tier is 1 scan per month with no credit card required. Starter is $299 per month and Growth is $999 per month, billed monthly by Paddle. Enterprise is by agreement. Plan limits are enforced by the API. Upgrading takes effect immediately. Downgrading takes effect at the end of the current billing period. If you exceed your plan&apos;s scan limit, the API returns 402 Payment Required. Paddle is our merchant of record and handles all payment processing.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">4. Refunds</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            See our Refund Policy at /refunds. First-time monthly subscribers on Starter or Growth can request a full refund within 14 days of the first charge if usage limits are not exceeded. Renewal charges are non-refundable once the renewal period has started.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">5. Acceptable use</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            Do not scan targets you do not own or have written permission to test. Do not use ShieldX to attack, overload, or probe third-party infrastructure. Do not attempt to bypass tenant isolation. Do not resell scan capacity. Do not attempt to reverse-engineer or decompile the service. Do not use the service to store or transmit malicious code. Do not attempt to access other tenants&apos; data. Do not use automated tools to scrape or abuse the API beyond documented rate limits.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">6. No guarantees</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            Scans are automated checks and do not constitute a penetration test or a complete security assessment. A clean scan does not mean an application is secure. ShieldX is pre-audit and does not claim SOC 2, HIPAA, or ISO 27001 certification for itself. Template questionnaire answers are generated from a template answer bank and are not legal or compliance advice. Compliance task tracking is a workflow tool and does not guarantee audit readiness. The Trust Score is computed from stored evidence and is not an independent security assessment.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">7. Limitation of liability</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            ShieldX is provided &quot;as is&quot; without warranty of any kind, express or implied, including but not limited to warranties of merchantability, fitness for a particular purpose, and non-infringement. To the maximum extent permitted by law, ShieldX is not liable for indirect, incidental, special, consequential, or punitive damages. Total liability for any claim is limited to the amount you paid ShieldX in the previous 12 months. This limitation applies to all claims, whether in contract, tort, or otherwise.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">8. Intellectual property</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            ShieldX owns all rights to the service, including the scanner, questionnaire engine, compliance framework mappings, and Trust Score algorithm. You retain ownership of your data, including scan results, questionnaire answers, and compliance task progress. You grant ShieldX a limited license to process your data to provide the service. You may not copy, modify, or distribute the service or its components.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">9. Termination</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            You can delete your tenant at any time through the dashboard or DELETE /api/tenants/me. We can suspend or terminate accounts that violate the acceptable use policy. Upon termination, your data is removed according to our Privacy Policy. Subscription charges stop at the end of the current billing period. We are not obligated to retain data after account deletion.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">10. Data processing</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            When ShieldX processes personal data on your behalf, we act as a processor and you act as the controller. See our Data Processing Addendum at /dpa for details on sub-processors, security measures, breach notification, and data deletion.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">11. Governing law</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            {/* [Founder fills jurisdiction] */}
            Governing law to be determined by the founder&apos;s jurisdiction. If you are based in Kenya, the laws of Kenya apply. Do not invent a US state or other jurisdiction.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">12. Dispute resolution</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            Any dispute arising from these terms will be resolved through good-faith negotiation first. If negotiation fails, disputes will be resolved through binding arbitration in the founder&apos;s jurisdiction. You waive the right to participate in class action lawsuits or class-wide arbitration.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">13. Changes to terms</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            We may update these terms at any time. We will update the &quot;Last updated&quot; date and notify registered users of material changes by email. Continued use of ShieldX after changes constitutes acceptance of the updated terms. If you do not agree to the changes, you must stop using the service and delete your account.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">14. Contact</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            founder@shieldstack.dev
          </p>
        </section>
      </div>

      <Footer />
    </main>
  );
}