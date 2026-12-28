# ShieldStack Security Posture

## Data stored per table (PII fields)

| Table | PII Fields |
|-------|-----------|
| tenants | name (non-sensitive), plan |
| users | email (PII), password_hash (PII), role |
| security_scans | target_url, status, findings (jsonb), score |
| questionnaire_answers | question_text, answer_text, confidence_score, framework |
| compliance_tasks | framework, task_name, status, evidence_url |
| audit_logs | action, resource_type, ip, user_agent |
| trust_events | event_type, resource_id, metadata (no PII) |

## Encryption in transit and at rest

- **In transit**: TLS via Cloudflare termination; all API endpoints use HTTPS
- **At rest**: Neon-managed, confirm plan — encryption at rest is handled by Neon Postgres; plan type to confirm
- **No specific cipher claim is made** unless Neon plan verification confirms it

## Access model

- **Founder**: sole Neon console user; all tenant data queried with tenant_id scoping
- **Tenant**: scoped queries via JWT tenantId; every SQL query is required to filter tenant_id from the JWT, and the query() guard throws if tenantId is missing
- **API**: all protected routes require verifyAuth middleware (JWT HS256)

## Data residency
- Data stored in us-east-1 (AWS, via Neon). Hostname: `ep-lingering-forest-am8m1no6-pooler.c-5.us-east-1.aws.neon.tech`
- No EU residency option on current plan
- Gate for EU customers: Neon EU region project required

## Incident response: 5-step minimum plan

1. Rotate JWT_SECRET — generate new 64-char secret via `openssl rand -base64 48`
2. Rotate DATABASE_URL — provision new Neon branch, update connection string
3. Revoke all JWTs — invalidate all existing tokens (jti revocation set)
4. Force password reset — require all users to set new password
5. Notify tenants within 72h — send email notification of security incident

**Status: NOT YET** — incident response plan documented but not yet automated or tested.

## SBOM section

- Server: `cd ~/saas && npm sbom --sbom-format cyclonedx > docs/sbom-server.json` — generated, 346705 bytes
- CLI: `npx @cyclonedx/cyclonedx-npm --output-file docs/sbom-cli.json` — generated, 209588 bytes
- Both files contain CycloneDX BOM with component list from npm dependencies