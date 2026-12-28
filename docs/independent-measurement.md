# Independent Measurement (honest, hand to a debate opponent)

## What has been measured

- Internal benchmark: Juice Shop run, TP=4, FP=1, FN=4, recall 50%, from docs/evidence-pack.md E19.
  - This is an internal measurement on a deliberately vulnerable app. It is not an independent measurement.
- Scanner: 10 fetch-based OWASP checks (A01–A10), fetch-based, no authentication, no active exploitation.
- Questionnaire: template library with template match score and disclaimer. Not AI/ML. Source is always "template".
- Trust Score: computed only from data ShieldX has access to (scan findings, questionnaire answers, compliance task completion). Not a security rating.

## What has NOT been measured

- Independent pentest of the scanner's accuracy (TP/FP/FN on a second target).
- SOC 2 audit of ShieldX itself.
- EU data residency (currently Cloudflare Workers, no region pinning).
- Churn, CAC, LTV (no paying customers yet).
- Independent security review of the ShieldX codebase.

## What would change this

- OWASP Juice Shop re-run after adding 4 named checks (A01 SPA admin, A06 package.json, A06 JS lib detection, A03 XSS canary), funded by $0.
- Independent pentest: $3k–$7k automated or $15k–$20k manual.
- SOC 2 audit: $15k–$30k over 3–6 months.
- First paying customer + recorded walkthrough = first honest testimonial (no invented quotes).

## Honest one-liner for a debate

"ShieldX has an internal recall of 50% on Juice Shop, no independent measurement, no paying customer, and no SOC 2 attestation. It is a tool that runs 10 fetch-based OWASP checks and auto-fills questionnaires from templates. That is what it is today."
