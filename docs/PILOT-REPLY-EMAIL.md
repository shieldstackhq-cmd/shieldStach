# ShieldX Pilot — Reply Email Template and 7-Day Plan

Status: **DRAFT — not sent.** Use only for founders who received a cold email from `outreach@mail.shieldex.dev`.

## 1. Reply template (founder running a SaaS)

**Subject:** Re: Is your SaaS OWASP 10 & GDPR ready?

**Body:**

Hi <name>,

Following up once. I'm offering 30 days of ShieldX Growth free — no card, no commitment — to a small group of founders, and I think your team would get real value out of it.

What the pilot includes:
- Run the 10-check OWASP scan on your own app and see where you stand before a buyer asks.
- Paste a customer's security questionnaire into the inbox and get template answers with a match score — approve each one before you send it.
- Publish a public Trust Center link your buyer opens instead of a spreadsheet.
- Invite your auditor to a 90-day read-only evidence room.

After 30 days the account auto-downgrades to Free (1 scan/month) unless you choose Starter ($299) or Growth ($999). No card is charged.

Start here: https://shieldex.dev/pilot
See a sample Trust Center: https://shieldex.dev/trust/demo
See what an auditor sees: https://shieldex.dev/pilot/auditor-demo

The only ask: one 15-minute call at the end to tell me what worked and what didn't.

Not an audit, not a certification, not a pentest. I pentested ShieldX myself and published the findings at shieldex.dev/security/pentest — same honesty applies to the pilot.

Yatich, founder@shieldstack.dev

## 2. Short versions for specific replies

### A. Founder running a SaaS (most of the cold list)

Use the full reply template in section 1.

### B. Founder already replied: "I have a questionnaire waiting"

Subject: Re: Is your SaaS OWASP 10 & GDPR ready?

Paste 3 questions here and I'll send back template answers with a match score from ShieldX. If it's useful, /pilot gives you 30 days Growth — no card. One call at the end.

Yatich, founder@shieldstack.dev

### C. Founder asked: "Are you SOC 2?"

Subject: Re: Is your SaaS OWASP 10 & GDPR ready?

We're pre-audit ourselves. That's why the pilot gives you a 90-day read-only auditor room — invite your auditor and let them look at the evidence directly. /pilot/auditor-demo shows what they'd see.

Yatich, founder@shieldstack.dev

## 3. Seven-day execution plan

### Day 1 — Send the reply

Send the reply template to the addresses from the Resend sent log in section 4. Only send to addresses in that log. Do not send to anyone who did not receive the cold email.

Sent-log note: the Resend log shows **17 sends to 14 unique addresses** from `outreach@mail.shieldex.dev`. For the exact subject `Is your SaaS OWASP 10 & GDPR ready?`, the log shows **9 sends to 7 unique addresses**. The log does not show 12 addresses. Pick the exact group you mean from section 4 before you send.

### Day 2 — Post the founder-group message

Post the message in `docs/PILOT-OUTREACH.md` section 2:

> Free 30-day pilot for ShieldX: all Growth features — questionnaire inbox, 10 OWASP checks, public Trust Center, 6 readiness checklists. No card, no commitment. After 30 days it downgrades to Free unless you upgrade. One 15-min call at the end if it was useful. shieldex.dev/pilot

### Day 3 — Reply to founders who answered

Any founder who replied → run the scan on their URL, send the top 3 findings, and send their Trust Center preview link.

### Day 4 — Post the auditor demo in one community

Post the `/pilot/auditor-demo` link in one accounting/audit-adjacent community (r/accounting, r/smallbusiness, or a CPA Slack). Use this short post:

> If your client just got a security questionnaire from a customer, here's what an auditor sees in their evidence room.

Link: https://shieldex.dev/pilot/auditor-demo

### Day 5 — Check in with pilot users

Any founder who started a pilot → send a personal email asking: "What did the scan find?"

### Day 6 — No outreach

Do not send more.

### Day 7 — Review the funnel

Review pilot activations at `/api/pilot/activations` (admin only). Count: who activated, who ran a scan, who answered a questionnaire. That is the first real funnel number.

## 4. Sent-log recipients (Resend)

Source: Resend sent-email log for `outreach@mail.shieldex.dev`. No addresses were invented.

### Exact subject: `Is your SaaS OWASP 10 & GDPR ready?`

| Sent (UTC) | Recipient | Status |
|---|---|---|
| 2026-12-27 09:47 | engage@trytruewind.com | delivered |
| 2026-12-27 09:48 | engage@trytruewind.com | delivered |
| 2026-12-27 09:49 | hello@trigger.dev | delivered |
| 2026-12-27 09:50 | hello@trigger.dev | delivered |
| 2026-12-27 09:51 | founders@trackstarhq.com | delivered |
| 2026-12-27 09:53 | jeremy@trackstarhq.com | delivered |
| 2026-12-27 09:54 | nir@traceloop.com | delivered |
| 2026-12-27 10:05 | gal@traceloop.com | delivered |
| 2026-12-27 10:06 | hello@tennr.com | delivered |

Unique addresses for this subject (7):

1. hello@tennr.com
2. gal@traceloop.com
3. nir@traceloop.com
4. jeremy@trackstarhq.com
5. founders@trackstarhq.com
6. hello@trigger.dev
7. engage@trytruewind.com

### Earlier cold emails from the same sender

| Sent (UTC) | Recipient | Subject | Status |
|---|---|---|---|
| 2026-12-25 20:05 | jb@evergrowth.io | Quick question JB | delivered |
| 2026-12-25 20:08 | wdjopa@genuka.com | Quick question Wilfried | delivered |
| 2026-12-25 20:11 | wngouamo@genuka.com | Quick question Walter | delivered |
| 2026-12-25 20:27 | shiv@howtosaas.com | Quick question Shiv | delivered |
| 2026-12-26 13:29 | chris@cellr.co | Quick question Chris | delivered |
| 2026-12-26 18:03 | founders@vector.co | Quick question Joshua | delivered |
| 2026-12-26 18:06 | founders@vector.co | Quick question Nick | delivered |
| 2026-12-26 18:08 | founders@vaero.co | Quick question Bryant | delivered |

Unique addresses from earlier sends (7):

1. jb@evergrowth.io
2. wdjopa@genuka.com
3. wngouamo@genuka.com
4. shiv@howtosaas.com
5. chris@cellr.co
6. founders@vector.co
7. founders@vaero.co

All unique recipients from `outreach@mail.shieldex.dev` (14 total):

1. hello@tennr.com
2. gal@traceloop.com
3. nir@traceloop.com
4. jeremy@trackstarhq.com
5. founders@trackstarhq.com
6. hello@trigger.dev
7. engage@trytruewind.com
8. jb@evergrowth.io
9. wdjopa@genuka.com
10. wngouamo@genuka.com
11. shiv@howtosaas.com
12. chris@cellr.co
13. founders@vector.co
14. founders@vaero.co

## 5. Do-nots

- Do not send to anyone who did not receive a cold email. Addresses came from a public source the founder chose; sending to anyone else is cold email.
- Do not repeat the reply. One follow-up per address. If there is no reply after Day 1, do not send a second follow-up. The founder-group post is the second touch.
- Do not promise "guaranteed to pass" or "SOC 2 certified".
