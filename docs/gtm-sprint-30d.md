# ShieldX 30-Day GTM Sprint

## Goal

Close the traction gap with one paying customer and one recorded walkthrough in 30 days.
Use only what exists today. Do not build new features. Do not invent testimonials.
Do not claim a pilot exists until an invoice or Stripe record exists.

## Target buyer

1–50 person SaaS founders who have been asked to fill a security questionnaire in the last 90 days.

## Free tier (verified 2026-12-20)

- Signup: POST /api/auth/signup {email, password, tenant_name}
- Free tier: 1 scan/month, no card required.
- Enforcement: POST /api/scans returns 402 {"error":"free_scan_limit"} when tenant plan='free' and scans_this_month >= 1.
- Verification output:
  - Scan 1 (fresh tenant): HTTP 200, scan created with 3 findings.
  - Scan 2 (same tenant, same month): HTTP 402 {"error":"free_scan_limit"}.

## Where to find them (exact searches)

- LinkedIn: "SOC 2 questionnaire" OR "security questionnaire" in posts from last 30 days, filter company size 1–50
- r/SaaS, r/startups, r/cybersecurity — search "security questionnaire" sort by new
- Hacker News: search "security questionnaire" and "vendor security review"
- X: "security questionnaire" min_faves:3 since:2026-11-01
- YC founder Slack / Techstars alumni channels if the founder has access

## Outreach email (under 100 words)

Subject: "Your last security questionnaire — 15 min?"

Body: "Hi [name], I saw you asking about [security questionnaire / SOC 2]. I built a tool that auto-fills questionnaires from a template library and runs 10 fetch-based OWASP checks on your app in under 15 seconds. Free scan, no card. If you have a questionnaire open right now, I'll run it against your app and show you what comes back. 15 minutes, no pitch. Reply with a time."

## The walkthrough (15 minutes, recorded with Loom or OBS)

- Minute 0–2: ask "what's the last questionnaire that blocked a deal?" — let them talk.
- Minute 2–5: share screen, sign up on shieldex.dev, run a scan on their staging URL. Show findings and severity.
- Minute 5–8: paste the first question from their real questionnaire into /dashboard questionnaire card. Show the template answer + template match score + the disclaimer.
- Minute 8–11: open /trust?tenant=<their slug> after opting in. Show the public Trust Center.
- Minute 11–13: show the CLI GitHub PR comment on a test repo.
- Minute 13–15: ask "if this existed at $299/month, would you use it for your next review?" — record the yes/no.

## The ask (only after the walkthrough)

- If yes: "Can I send you a Stripe invoice for $299 for the first month so we can count you as a customer and start a case study?"
- If maybe: "What would need to be true for you to pay today?"
- If no: "What's the one thing that would make this useful?"

## Daily quotas

- 20 outreach (email + LinkedIn InMail)
- 2 calls booked
- 1 demo run
- 1 LinkedIn post

## Week-by-week milestones

- W1: 100 contacted + 5 calls
- W2: 3 demos + 2 trials
- W3: 5 trials + 3 paying
- W4: target 10 paying at $299 = $2,990 MRR (target, not traction)

## Kill criterion

<3 paying by day 30 → revisit pricing with Prompt-5 experiment, not pivot product.

## Pipeline schema

- name, company, role, source, stage (contacted/replied/booked/demo/trial/paid/lost)
- next_action, next_date, notes

## What this sprint does NOT do

- Does not build new features. The code is done.
- Does not invent testimonials. If no customer pays in 30 days, the Testimonials section stays at "Customer testimonials are being collected."
- Does not claim a pilot exists until an invoice or Stripe record exists.
- Does not touch the roadmap items marked "not built" — they stay "not built."
