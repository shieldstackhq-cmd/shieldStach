# ShieldStack - SaaS Security & Compliance Platform

## Overview
ShieldStack is a multi-tenant SaaS security and compliance platform that protects your SaaS from OWASP Top 10 vulnerabilities, automates compliance (SOC2, GDPR, HIPAA), and provides real-time security scanning.

## Architecture
- **Frontend**: Next.js (deployed on Vercel Pages)
- **Backend**: Hono (deployed on Vercel Workers)
- **Database**: Neon Postgres (serverless, autoscaling)
- **Load Balancer**: Vercel Load Balancing
- **Security**: OWASP Top 10 integrated

## Quick Start

### Prerequisites
- Node.js 20+
- Docker (for local Postgres)
- (Optional) Vercel account
- (Optional) Neon account

### Local Development

```bash
# Start database
docker compose up -d

# Start backend
cd server && npm install && npm run dev

# Start frontend
cd client && npm install && npm run dev
```

### Environment Variables

**Server (.env):**
```
DATABASE_URL=postgres://admin:password@localhost:5432/shieldstack
JWT_SECRET=your-secret-here
PORT=8787
```

**Client (.env.local):**
```
NEXT_PUBLIC_API_URL=http://localhost:8787
```

## Deployment

### Neon (Database)
1. Create a Neon project at https://neon.tech
2. Copy the connection string to `DATABASE_URL`
3. Run `npx drizzle-kit push` to create tables

### Vercel Workers (Backend)
```bash
cd server
npx vercel deploy
```

### Vercel Pages (Frontend)
```bash
cd client
npx vercel pages deploy .next
```

## OWASP Top 10 Integration

| OWASP | Control | Implementation |
|-------|---------|----------------|
| A01 Broken Access Control | JWT + Tenant Isolation | `verifyAuth` middleware |
| A02 Cryptographic Failures | bcrypt hashing | `auth.ts` |
| A03 Injection | Parameterized queries | Drizzle ORM |
| A04 Insecure Design | Input validation | Zod schemas |
| A05 Security Misconfiguration | Security headers | `index.ts` middleware |
| A06 Vulnerable Components | Dependency audits | npm audit |
| A07 Auth Failures | JWT expiration, rate limiting | `auth.ts`, `rateLimiter` |
| A08 Data Integrity | CSRF protection | `validate` middleware |
| A09 Logging Failures | Request logging | `rateLimiter` |
| A10 SSRF | URL validation | `scans.ts` |

## Pentest

```bash
./scripts/pentest.sh http://localhost:8787
```

## API Endpoints

- `POST /api/auth/signup` - Create account
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `GET /api/tenants` - List tenants
- `POST /api/tenants` - Create tenant
- `GET /api/tenants/:id` - Get tenant
- `PATCH /api/tenants/:id` - Update tenant
- `DELETE /api/tenants/:id` - Delete tenant
- `POST /api/scans` - Start security scan
- `GET /api/scans` - List scans
- `GET /api/scans/:id` - Get scan results

## License
MIT
