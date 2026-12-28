# ShieldStack Makefile — CI/local dev targets

.PHONY: install migrate seed typecheck test test-e2e deploy verify demo all

install:
	@echo "📦 Installing deps..."
	@npm install
	@cd server && npm install
	@cd client && npm install
	@cd packages/cli && npm install

migrate:
	@echo "🗃️ Running database migrations..."
	@psql "$DATABASE_URL" -f migrations/001_init.sql
	@psql "$DATABASE_URL" -f migrations/002_audit_logs.sql

seed:
	@echo "🌱 Seeding demo data..."
	@npx tsx scripts/seed-demo.ts
	@npx tsx scripts/seed-questionnaire.ts

typecheck:
	@echo "🔍 Running TypeScript type check..."
	@npx tsc --noEmit

test:
	@echo "🧪 Running unit + regression tests..."
	@npx vitest run

test-e2e:
	@echo "🔗 Running E2E demo tests..."
	@BASE_URL=$BASE_URL npx vitest run tests/e2e-demo.test.ts

deploy:
	@echo "🚀 Deploying to Cloudflare Workers..."
	@npx wrangler deploy

verify:
	@echo "✅ Running deploy verification checklist..."
	@bash scripts/verify-deploy.sh

demo:
	@echo "📊 Running demo output capture..."
	@bash scripts/verify-demo-output.sh

all: install migrate seed typecheck test deploy verify demo
	@echo "✅ Full ShieldStack build cycle complete"