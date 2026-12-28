# ShieldX — Founder Outreach Playbook (Customer Acquisition)

Target: SaaS founders/CTOs whose enterprise customers ask for security proof (questionnaires).
Offer: "Answer the questionnaire your customer sent you — in minutes, with evidence."

## 1. Deliverability first (do not skip)

- Send from a **dedicated subdomain**, not the main domain: `mail.shieldex.dev` or `outreach.shieldex.dev`. This protects `shieldex.dev` reputation if a campaign goes wrong.
- Add SPF, DKIM, DMARC for the subdomain (reuse the Resend setup already on `shieldex.dev`).
- Warm up the new subdomain for 2–4 weeks: start 10–20 emails/day, ramp to 50–100/day. Never jump to volume.
- Use a cold-email tool with built-in warmup (Instantly, Smartlead, Lemlist) instead of sending from Gmail/Workspace directly.
- One inbox per sender. Rotate inboxes only after warmup.
- Keep bounce rate under 5% and spam-complaint rate under 0.1%. Stop a campaign if either rises.
- Send plain text. No images, no tracking pixels, no links in the first email. One link max in follow-ups.
- Always include: real sender name + company, physical address, and a one-click unsubscribe. This is required by CAN-SPAM and GDPR.
- Never buy lists. Build a targeted list from LinkedIn, Crunchbase, Product Hunt, YC directory, or G2.
- Personalize every email with at least one specific detail about the recipient (their product, a recent launch, a job post, a customer they named). No mail-merge blasts.

## 2. Targeting

Best-fit founders:
- B2B SaaS, 1–50 employees, selling to mid-market/enterprise.
- Recently closed a deal that required a security questionnaire (signals: "SOC 2", "security review", "vendor assessment" in job posts or blog).
- No dedicated security hire yet.
- Raised seed/Series A in the last 12 months (has budget, has new enterprise customers).

Skip: consumer apps, companies with a CISO already, companies that already use Vanta/Drata (target them later as switchers).

## 3. Email sequence (4 touches, then stop)

### Email 1 — Value first, no ask (Day 0)

Subject: quick question about [their product] + security reviews

Hi [First name],

Saw [specific detail: launch / funding / customer win]. Congrats.

Quick question — when an enterprise customer sends you a security questionnaire (SOC 2, SIG, CAIQ), who owns the answer today? Most founders I talk to say it lands on their desk at 11pm.

I'm building ShieldX to take that off your plate: paste the questionnaire, get answers with evidence attached, share a Trust Center link instead of a spreadsheet.

Worth a 15-min look, or not a fit right now?

[Your name]
ShieldX — shieldex.dev

### Email 2 — Follow-up with proof (Day 3)

Subject: re: quick question about [their product] + security reviews

Hi [First name],

Following up. We just published our own pentest at shieldex.dev/security/pentest — 9 findings, all fixed, full report public. We eat our own cooking.

If questionnaires are eating your week, happy to show you how a Trust Center link replaces the spreadsheet. 15 min, no slides.

[Your name]

### Email 3 — Different angle (Day 7)

Subject: [their company] vs. SOC 2 cost

Hi [First name],

Most early-stage SaaS founders skip SOC 2 because it costs $50K–$100K and takes 6 months. Then a deal stalls because the buyer's security team wants proof.

ShieldX is the $0–$99/month version: scan, track readiness, answer the questionnaire, share the Trust Center. Not a replacement for SOC 2 — a way to not lose the deal while you get there.

Worth 15 min?

[Your name]

### Email 4 — Breakup (Day 14)

Subject: closing the loop

Hi [First name],

I'll stop emailing after this. If security questionnaires ever become a bottleneck, reply "yes" and I'll send a 2-minute demo link.

Either way, good luck with [their product].

[Your name]

## 4. Rules that keep you off spam lists

- One clear CTA per email. Never "book a call / read the blog / follow us".
- Keep subject lines under 50 characters, no ALL CAPS, no exclamation marks, no "Re:" tricks.
- No attachments. Link to a public page only after the first reply.
- Match the recipient's tone. Founders write short. Write short.
- Stop after 4 touches. Do not re-add the same person for 90 days.
- Reply to every reply within 24 hours, even "not interested" — a human reply protects your sender reputation.
- Track opens with the tool's built-in tracking, not a separate pixel service.

## 5. Metrics to watch

- Reply rate target: 5–15% (personalized) vs. 1–3% (generic).
- Positive reply rate target: 2–5%.
- Booked calls: 1–2% of sent.
- If reply rate drops below 3% after 50 sends, rewrite the first email.

## 6. What to NOT do

- Do not send from `shieldstackhq@gmail.com` or any free inbox. Use the warmed subdomain.
- Do not CC multiple founders in one email.
- Do not use "Hi [First name]" with a blank name — verify every merge field.
- Do not automate LinkedIn DMs and cold email to the same person in the same week.
- Do not claim SOC 2 certification for ShieldX. We are pre-audit. Say "SOC 2 readiness checklist" only.

## 7. Next steps for the founder

1. Buy the subdomain `mail.shieldex.dev` (or `outreach.shieldex.dev`) and connect it to Resend.
2. Pick a cold-email tool and start warmup (2–4 weeks before any campaign).
3. Build a list of 200–500 best-fit founders with one personalization note each.
4. Send Email 1 to the first 20. Watch metrics. Iterate before scaling.
5. Report back: reply rate, positive replies, booked calls. Adjust templates.
