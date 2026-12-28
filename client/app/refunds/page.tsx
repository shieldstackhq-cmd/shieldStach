"use client";

import { Nav } from "../../components/Nav";
import { Footer } from "../../components/Footer";

export default function RefundsPage() {
  return (
    <main className="bg-[#0A0A0A] min-h-screen text-[#F5F3EF]">
      <Nav />

      <div className="container max-w-[800px] mx-auto px-6 py-24">
        <p className="uppercase text-[11px] tracking-[0.2em] text-[#A78BFA]">
          LEGAL
        </p>
        <h1 className="mt-6 font-display text-[clamp(2rem,4vw,3rem)] text-[#F5F3EF]">
          Refund Policy
        </h1>
        <p className="mt-2 text-white/60 text-[13px]">
          Last updated: December 20, 2026
        </p>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">1. 14-day refund</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            First-time monthly subscribers on Starter or Growth can request a full refund within 14 days of the first charge if you have not run more than 5 scans or submitted more than 10 questionnaire questions on the paid plan. Email founder@shieldstack.dev from the account email. Refunds are not available for accounts that have exceeded these usage thresholds.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">2. How refunds are processed</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            Refunds are processed through Paddle (our merchant of record). Paddle returns the payment to the original payment method. Expect 5–10 business days for the refund to appear on your statement. Refunds are issued in the original currency. Partial refunds are not available for monthly plans — you receive either a full refund within the 14-day window or no refund.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">3. Renewals</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            Renewal charges are non-refundable once the renewal period has started, but you can cancel any time from the billing portal to stop future charges. Cancellation takes effect at the end of the current billing period. You retain access to paid features until the end of the period you have already paid for.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">4. Enterprise contracts</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            Enterprise contracts have separate refund terms in the signed agreement. Contact founder@shieldstack.dev to discuss enterprise refund terms before signing.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">5. Service unavailability</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            If ShieldX is unavailable for more than 7 consecutive days due to our fault, we will issue a pro-rated credit for the affected month. The credit is applied to your next billing cycle. Service unavailability caused by third-party providers (Cloudflare, Neon, Paddle) does not qualify for credit unless ShieldX failed to mitigate within a reasonable time.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">6. Chargebacks</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            Chargebacks filed without contacting us first may result in account suspension. Email founder@shieldstack.dev first — we will resolve it faster than a bank dispute. If you have a billing issue, contact us before initiating a chargeback. We respond to all billing inquiries within 48 hours.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">7. Free tier</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            The free tier requires no payment and has no refund applicable. Free tier users receive 1 scan per month. If you upgrade to a paid plan and then downgrade, you return to the free tier scan limit at the end of the paid period.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">8. Cancel any time</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            Click Manage subscription in the dashboard Billing card, or email founder@shieldstack.dev. Cancellation stops future charges immediately. You retain access to paid features until the end of the current billing period. No cancellation fees.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">9. Contact</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            founder@shieldstack.dev
          </p>
        </section>
      </div>

      <Footer />
    </main>
  );
}