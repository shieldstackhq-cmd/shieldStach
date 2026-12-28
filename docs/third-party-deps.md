# Third-Party Dependency Inventory

## Server Dependencies (from `npm ls --all --json` in server/)

| Package | Version | Purpose |
|---|---|---|
| @neondatabase/serverless | 1.2.2 | Neon Postgres serverless driver for Cloudflare Workers |
| @hono/node-server | 2.1.13 | Node server adapter for Hono |
| @hono/zod-validator | 0.9.1 | Zod validation for Hono |
| bcryptjs | 3.0.3 | Password hashing |
| hono | 5.0.3 | Web framework for Cloudflare Workers |
| jose | 5.10.0 | JWT/JWS implementation |
| jsonwebtoken | 9.0.3 | JWT creation/verification |
| cors | 2.8.6 | CORS middleware |
| dotenv | 18.0.10 | Environment variable loading |
| drizzle-orm | 0.45.4 | ORM for Neon Postgres |
| helmut | 9.0.0 | Security headers |
| pg | 8.23.1 | Postgres client (not used in Workers — server-side only) |
| zod | 4.6.7 | Schema validation |

## CLI Dependencies (from `npm ls --all --json` in root/)

| Package | Version | Purpose |
|---|---|---|
| @neondatabase/serverless | 1.2.2 | Neon Postgres serverless driver |
| bcryptjs | 3.0.3 | Password hashing |
| hono | 5.0.3 | Web framework |
| jose | 5.10.0 | JWT/JWS |
| jsonwebtoken | 9.0.3 | JWT creation/verification |
| typescript | 7.1.2 | Type compiler |
| wrangler | 4.176.0 | Cloudflare Workers CLI |

## Infrastructure (not npm packages)

| Component | Description |
|---|---|
| Cloudflare Workers | Runtime platform; all API code runs on V8 isolates |
| Neon Postgres | Serverless Postgres with branching, PITR, AI Gateway |
| GitHub API | For PR comments (GITHUB_TOKEN binding) |
| npm registry | Package distribution; all deps fetched at deploy time |

## Risk Notes

- **Neon: DB outage** = full platform outage, PITR available on paid plan
- **Cloudflare isolates** = no TCP socket; all DB goes through Neon HTTP driver
- **GitHub API** = rate-limited; failures mean PR comments not posted