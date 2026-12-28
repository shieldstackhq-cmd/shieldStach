# API Inventory

## Auth (/api/auth)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| POST | /signup | No | Create user + tenant, generate verification token |
| POST | /login | No | Authenticate, return JWT + refresh token |
| GET | /me | JWT | Get current user info + email_verified |
| POST | /revoke-all | JWT | Revoke all tokens |
| POST | /accept-invite | No | Accept team invitation |
| GET | /verify-email | No | Verify email with token |
| POST | /resend-verification | JWT | Resend verification email |
| POST | /forgot-password | No | Request password reset |
| POST | /reset-password | No | Reset password with token |
| POST | /mfa/setup | JWT | Generate TOTP secret |
| POST | /mfa/verify-setup | JWT | Verify setup code, enable MFA |
| POST | /mfa/disable | JWT | Disable MFA |
| POST | /mfa/verify-login | No | Complete MFA login |
| POST | /mfa/recover | No | Use recovery code |
| POST | /mfa/regenerate-recovery-codes | JWT | Regenerate recovery codes |
| POST | /mfa/step-up | JWT | Get MFA-verified token |
| POST | /refresh | No | Rotate refresh token |
| GET | /sessions | JWT | List active sessions |
| DELETE | /sessions/:id | JWT | Revoke specific session |
| DELETE | /sessions | JWT | Revoke all other sessions |

## Tenants (/api/tenants)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | /me | JWT | Get tenant info + email_verified |
| PATCH | /me | JWT | Update tenant settings |
| DELETE | /me | JWT | Delete tenant (step-up auth) |
| GET | /export | JWT | Export tenant data (step-up auth) |
| POST | /pause | JWT | Pause tenant |
| POST | /downgrade | JWT | Downgrade to free |
| POST | /regional-pricing | JWT | Check regional pricing eligibility |
| POST | /invite | JWT (admin) | Invite team member |
| GET | /members | JWT | List team members |
| PATCH | /members/:id | JWT (admin) | Change member role |
| DELETE | /members/:id | JWT (admin) | Remove member |

## Scans (/api/scans)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List scans |
| POST | / | JWT | Create scan (SSRF-protected); records diff against previous scan and returns `diff` counts |
| GET | /:id | JWT | Get scan details |
| GET | /:id/diff | JWT | Compare scan with previous scan on same target; `?details=true` returns full new/fixed/still-open findings |
| POST | /:id/comments | JWT | Add comment |

## Questionnaire (/api/questionnaire)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List answers |
| POST | / | JWT | Submit answer |
| POST | /parse | JWT | Parse questionnaire |

## Compliance (/api/compliance)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List tasks |
| PATCH | /:id | JWT | Update task status |

## Trust (/api/trust)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | Get trust score |
| GET | /public/:slug | No | Public trust center |
| GET | /badge/:slug | No | Trust badge SVG |
| GET | /passport/:token | No | Trust passport |

## API Keys (/api/api-keys)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List API keys |
| POST | / | JWT (step-up) | Create API key |
| DELETE | /:id | JWT | Revoke API key |

## Webhooks (/api/webhooks)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List webhooks |
| POST | / | JWT | Create webhook (SSRF-protected) |
| DELETE | /:id | JWT | Delete webhook |

## Alerts (/api/alerts)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List alerts |
| POST | / | JWT | Create alert (min_severity filters new-finding alerts) |
| GET | /:id/deliveries | JWT | List alert deliveries for a channel |

## Scan Credentials (/api/scan-credentials)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List credentials |
| POST | / | JWT | Create credential |

## Billing (/api/billing)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | Get billing info |
| POST | /checkout | JWT | Create checkout |
| POST | /webhook | No | Paddle webhook |

## SSO (/api/sso)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | /config | JWT | Get SSO config |
| POST | /config | JWT | Update SSO config |

## Tenant Keys (/api/tenant-keys)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List tenant keys |
| POST | / | JWT | Create tenant key |

## Approvals (/api/approvals)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List approvals |
| POST | /:id/approve | JWT | Approve action |
| POST | /:id/reject | JWT | Reject action |

## Vendors (/api/vendors)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List vendors |
| POST | / | JWT | Create vendor |
| PATCH | /:id | JWT | Update vendor |
| DELETE | /:id | JWT | Delete vendor |

## Remediations (/api/remediations)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List remediations |
| POST | / | JWT | Create remediation |

## Audit (/api/audit)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List audit logs |

## Schedules (/api/schedules)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List schedules (includes last_scan_id and last_diff) |
| POST | / | JWT | Create schedule |
| PATCH | /:id | JWT | Update schedule |
| DELETE | /:id | JWT | Delete schedule |
| GET | /:id/runs | JWT | List last 10 schedule runs |
| POST | /:id/run | JWT (admin/owner) | Trigger manual run; records scan diff and alerts only on new findings |

## AI Systems (/api/ai-systems)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List AI systems |
| POST | / | JWT | Create AI system |
| PATCH | /:id | JWT | Update AI system |
| DELETE | /:id | JWT | Delete AI system |

## Share Links (/api/share-links)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List share links |
| POST | / | JWT | Create share link |
| DELETE | /:id | JWT | Revoke share link |

## Share (/api/share)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | /:token | No | View shared content |

## Risks (/api/risks)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List risks |
| POST | / | JWT | Create risk |
| PATCH | /:id | JWT | Update risk |

## Documents (/api/documents)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List documents |
| POST | / | JWT | Upload document |
| PATCH | /:id | JWT | Update document |

## Actions (/api/actions)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | / | JWT | List actions |
| POST | /:id/approve | JWT | Approve action |
| POST | /:id/dismiss | JWT | Dismiss action |

## Self-test vs. buyer-share

| Feature | Self-test | Buyer-share |
|--------|-----------|-------------|
| Scan frequency | 1 scan/month (Free) | Unlimited (Growth) |
| Trust Center | Private dashboard only | Public share link |
| Questionnaire | Private answers | Deflected to buyer |
| Framework add-ons | Readiness checklists only | Certification add-ons |
| Trust Score | 0-100 gauge | Buyer visibility flag |

## Feature Flags (/api/feature-flags)
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | /public | No | Get all feature flags (public) |
| GET | / | JWT (admin) | List all flags with details |
| PATCH | /:key | JWT (admin) | Toggle a feature flag |

## Health
| Method | Path | Auth | Purpose |
|--------|------|------|---------|
| GET | /healthz | No | Health check |
| GET | /readyz | No | Readiness check |
| GET | /metrics | API key | Metrics (admin) |
| GET | /.well-known/security.txt | No | Security contact info |