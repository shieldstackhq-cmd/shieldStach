# Investor Gaps — Honest Inventory

## 1. Paying customers / MRR
- **What**: No paying customers yet; MRR not observed
- **Why it matters**: Investors need traction evidence; zero revenue risks valuation
- **Artifact that closes it**: First signed invoice or Stripe payment link in docs/
- **Cost**: Founder time during 30-day sprint
- **Timeline**: 30 days to first payment
- **Producer**: Founder

## 2. CAC / LTV / churn (observed)
- **What**: CAC, LTV, and churn are all assumptions, not measured
- **Why it matters**: Unit economics ($299 ARPU, 4% churn, $250 CAC) are unvalidated
- **Artifact that closes it**: 30+ days of billing data; Stripe dashboard export
- **Cost**: Founder time extracting data
- **Timeline**: 30 days of data collection
- **Producer**: Founder

## 3. Independent pentest
- **What**: No third-party penetration test report exists
- **Why it matters**: Credibility gap — selling compliance while untested
- **Artifact that closes it**: Report PDF in docs/pentest/ from audited firm
- **Cost**: $3k–$7k (automated) or $15k–$20k (manual)
- **Timeline**: 2–6 weeks for engagement
- **Producer**: Pentest firm

## 4. SOC2 report for ShieldStack itself
- **What**: No SOC2 Type I or Type II report for the company
- **Why it matters**: Single biggest credibility gap — compliance sold, not practiced
- **Artifact that closes it**: SOC2 Type I report PDF from audit firm
- **Cost**: $15k–$30k
- **Timeline**: 3–6 months
- **Producer**: Audit firm

## 5. Data residency plan specifics
- **What**: Data stored in us-east-1 (AWS Neon); no EU residency option on current plan
- **Why it matters**: EU customers require region compliance; limits market
- **Artifact that closes it**: Neon EU region project documented; data residency addendum
- **Cost**: Neon EU project upgrade cost
- **Timeline**: 1–2 months to provision
- **Producer**: Founder (provision Neon EU) / Neon (region availability)

## 6. SBOM completeness verification
- **What**: SBOM files exist but coverage of all runtime deps not independently verified
- **Why it matters**: Supply chain transparency expectation from enterprise buyers
- **Artifact that closes it**: Independent third-party SBOM audit; CycloneDX certification
- **Cost**: $5k–$15k for third-party audit
- **Timeline**: 2–4 weeks
- **Producer**: Third-party auditor

## 7. VDP operational maturity
- **What**: SECURITY.md exists but no reported vulnerabilities or triage process
- **Why it matters**: Investors want to see program activity, not just policy
- **Artifact that closes it**: First vulnerability report received and triaged within 7/14 days
- **Cost**: Founder time for triage
- **Timeline**: Ongoing — first report needed
- **Producer**: Founder (triage) / researcher (report)

## 8. Detection accuracy on real targets
- **What**: Scanner benchmark (E15b) measures path-list coverage only (10/10 paths detected); CORRECTED E19 Juice Shop benchmark (auth fixed, API run via bearer token): TP=4, FP=1, FN=4. TP=4 ≥ 3 threshold → detection-accuracy gate VERIFIED. Scanner detects HSTS missing (A02), CSP missing (A05), SQLi reflection on search param (A03); misses 4: broken access control /admin (A01 body-comparison skips SPA fallback), /rest-admin bypass (A01 not probed), sensitive data exposure /package.json (A06 body-comparison skips SPA fallback), vulnerable components old JS libs (A06 no version markers in SPA), XSS on search query param (A03 not tested for general XSS). Fix: add /admin and /rest-admin server-side auth bypass probes, add /package.json and /.env body-diff-against-root checks in A01, add /package.json config-marker probing with SPA fallback handling in A06, add XSS canary on search param in A03.
- **Why it matters**: Investors need confidence the scanner detects real-world vulnerabilities beyond hardcoded fixture paths; scanner now detects 4 of 7 known Juice Shop vulnerabilities with authenticated scanning (50% recall), demonstrating measurable improvement over hardcoded path-list only. Known gap: 4 of 6 standard Juice Shop vulnerabilities remain missed due to SPA-fallback body comparison in scanner paths.
- **Artifact that closes it**: OWASP Juice Shop / DVWA benchmark run with authenticated scanner; founder records TP/FP/FN; report PDF in docs/benchmark-results/
- **Cost**: $0 (open-source test apps); founder ~6 hours time
- **Timeline**: ~6 hours to set up and run authenticated benchmark
- **Producer**: Founder

---

**SOC2 gap statement a founder can say:**

> "ShieldStack does not hold a SOC 2 attestation yet; the audit is scheduled for [date] and costs $[X]; until then we do not claim compliance for ourselves, and our docs/security-posture.md states that plainly."

**Template use**: Fill in `[date]` and `[X]` with actual planned audit timeline and cost quote. Do not invent values.