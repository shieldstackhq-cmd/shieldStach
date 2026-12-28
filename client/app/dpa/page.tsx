"use client";

import { Nav } from "../../components/Nav";
import { Footer } from "../../components/Footer";

export default function DPAPage() {
  return (
    <main className="bg-[#0A0A0A] min-h-screen text-[#F5F3EF]">
      <Nav />

      <div className="container max-w-[800px] mx-auto px-6 py-24">
        <p className="uppercase text-[11px] tracking-[0.2em] text-[#A78BFA]">
          LEGAL
        </p>
        <h1 className="mt-6 font-display text-[clamp(2rem,4vw,3rem)] text-[#F5F3EF]">
          Data Processing Addendum
        </h1>
        <p className="mt-2 text-white/60 text-[13px]">
          Last updated: December 20, 2026
        </p>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">1. Scope</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            This DPA applies when ShieldX processes personal data on behalf of a customer tenant. ShieldX is the processor; the customer is the controller. This DPA is incorporated by reference into the Terms of Service. It applies to all customer data processed through the ShieldX platform, including data submitted via the dashboard, API, and integrations.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">2. Data processed</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            Email addresses of users in the tenant, tenant name, and any personal data included in questionnaire answers or uploaded evidence URLs. Scan target URLs may contain personal data if the customer includes it in the URL. Alert channel configurations may include email addresses or webhook URLs. API keys are hashed and do not contain personal data. We process only the data necessary to provide the service.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">3. Sub-processors</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            Cloudflare (Workers, Pages, DNS) — hosting and edge delivery. Neon (Postgres us-east-1) — database storage. Paddle (billing) — payment processing and subscription management. Resend (email alerts when configured) — email delivery. The list is available at /dpa#sub-processors and will be updated before new sub-processors are added. We will notify affected tenants 30 days before adding a new sub-processor.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">4. Security measures</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            Tenant isolation at the SQL layer (every query filters tenant_id from the JWT). Bcrypt password hashing with salt. HS256 JWT sessions with configurable expiry. TLS in transit for all connections. Neon-managed encryption at rest. API keys stored as SHA-256 hashes. Webhook payloads signed with HMAC-SHA256. Scans reject localhost and private IP ranges to prevent SSRF. Rate limiting on authentication and scan endpoints. No third-party analytics or tracking.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">5. Breach notification</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            ShieldX will notify affected tenants within 72 hours of confirming a breach that affects their data. Notification will include the nature of the breach, the categories of data affected, the approximate number of records, the likely consequences, and the measures taken or proposed to address it. We will cooperate with the customer's investigation and provide all available information.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">6. Data deletion</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            On tenant deletion, ShieldX removes tenant-scoped rows including scans, questionnaire answers, compliance tasks, audit logs, trust events, API keys, webhooks, alert channels, and scan credentials. Backups may retain data for up to 30 days. After the backup retention period, all data is permanently deleted. Deletion is irreversible.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">7. Data residency</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            All customer data is stored in Neon Postgres in us-east-1. EU residency is not available on the current plan. If you require EU residency, contact founder@shieldstack.dev to discuss options. Data is not transferred outside the United States except as needed for service delivery (e.g., Cloudflare edge caching).
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">8. Data subject rights</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            ShieldX will assist the customer in responding to data subject access requests, deletion requests, and portability requests. We provide export functionality through the dashboard and API. We will respond to customer requests within 30 days. We do not charge for reasonable assistance with data subject rights.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">9. Audit and compliance</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            ShieldX maintains audit logs for all significant actions within a tenant. Customers can export audit logs via the API. We will cooperate with reasonable audit requests from customers or their auditors, subject to confidentiality obligations. We do not provide third-party audit reports because we are pre-audit.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">10. Liability</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            ShieldX's liability under this DPA is limited to the same extent as set forth in the Terms of Service. Our total liability for any claim arising from data processing is limited to the amount you paid ShieldX in the previous 12 months.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">11. Term and termination</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            This DPA remains in effect for as long as ShieldX processes personal data on behalf of the customer. Upon termination of the service agreement, ShieldX will delete or return all personal data within 30 days, except where retention is required by law.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-white text-lg font-semibold">12. Contact</h2>
          <p className="mt-3 text-white/70 text-[15px] leading-relaxed max-w-[65ch]">
            founder@shieldstack.dev
          </p>
        </section>

        <p className="mt-12 text-white/60 text-[13px] leading-relaxed max-w-[65ch]">
          This DPA is a template for pre-revenue use. Sign a counter-signed copy by emailing founder@shieldstack.dev.
        </p>
      </div>

      <Footer />
    </main>
  );
}