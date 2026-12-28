"use client";

import { Nav } from "../../components/Nav";
import { Footer } from "../../components/Footer";

export default function PrivacyPage() {
  return (
    <main className="bg-[#0A0A0A] min-h-screen text-[#F5F3EF]">
      <Nav />

      <div className="container max-w-[800px] mx-auto px-6 py-24">
        <p className="uppercase text-[11px] tracking-[0.2em] text-[#A78BFA]">
          LEGAL
        </p>
        <h1 className="mt-6 font-display text-[clamp(2rem,4vw,3rem)] text-[#F5F3EF]">
          Privacy Policy
        </h1>
        <p className="mt-2 text-white/60 text-[13px]">
          Last updated: December 20, 2026
        </p>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">1. Who we are</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            ShieldX is a security readiness tool for SaaS teams. We run automated fetch-based OWASP checks, auto-fill security questionnaires from a template answer bank, track compliance tasks, and compute a Trust Score from evidence you already have. Contact: founder@shieldstack.dev
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">2. What we collect</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            When you sign up we store your email, bcrypt-hashed password, tenant name, and a tenant ID. When you run a scan we store the target URL, the timestamp, the HTTP responses the scanner received (headers, status codes, response body hashes for SPA detection), and the findings. When you use the questionnaire feature we store the question text, the template answer, and the template match score. When you complete compliance tasks we store the task name, status, and any evidence URL you add. When you configure alerts we store the channel type, config, and minimum severity. When you use API keys we store the SHA-256 hash of the key (never the plaintext).
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">3. What we do not collect</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            We do not store payment card data — Paddle handles checkout and we receive only a customer ID and subscription event. We do not use third-party analytics or advertising trackers. We do not train ML models on your data. We do not collect data from people who have not signed up. We do not scan targets without you submitting them. We do not collect IP addresses for tracking purposes.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">4. How we use it</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            To provide the dashboard, run scans, generate template answers, compute the Trust Score from your stored evidence, and send alerts you have configured. We use your email to send alert notifications when you configure email channels and to communicate material changes to this policy. We do not use your data for marketing without consent.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">5. Who we share it with</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            Cloudflare (Workers, Pages, DNS) — hosting and edge delivery. Neon (Postgres hosting in us-east-1) — database storage. Paddle (billing) — payment processing and subscription management. Resend (email alerts) if you configure email channels. We do not sell data. We do not share data with advertisers. We share data with law enforcement only when required by law.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">6. Retention and deletion</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            You can delete your tenant and all tenant-scoped rows via the dashboard settings or DELETE /api/tenants/me. Deletion removes scans, questionnaire answers, compliance tasks, audit logs, and trust events for your tenant. Backups may retain data for up to 30 days. API keys are hashed and cannot be recovered after creation. Webhook delivery logs are retained for 90 days.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">7. Your rights</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            Email founder@shieldstack.dev to request export or deletion. We respond within 30 days. You can access your data through the dashboard at any time. You can export scan results, questionnaire answers, and compliance task history. You can delete your account and all associated data through the dashboard settings.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">8. Security</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            Passwords are bcrypt-hashed. Sessions are HS256-signed JWTs. Every SQL query filters tenant_id from the JWT. Scans reject localhost and private IP ranges. All data is transmitted over TLS. Database connections use SSL. API keys are stored as SHA-256 hashes. Webhook payloads are signed with HMAC-SHA256. We do not store payment card data.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">9. International data transfers</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            All customer data is stored in Neon Postgres in us-east-1. If you are located outside the United States, your data will be transferred to and processed in the United States. EU residency is not available on the current plan. We rely on standard contractual clauses for international transfers where applicable.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">10. Children&apos;s privacy</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            ShieldX is not intended for use by children under 16. We do not knowingly collect personal data from children. If you believe a child has provided us with personal data, contact founder@shieldstack.dev.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">11. Changes</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            We will update the &quot;Last updated&quot; date when this policy changes and email registered users for material changes. Continued use of ShieldX after changes constitutes acceptance of the updated policy.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">12. Contact</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            founder@shieldstack.dev
          </p>
        </section>
      </div>

      <Footer />
    </main>
  );
}