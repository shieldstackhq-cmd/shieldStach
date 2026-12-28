// scripts/evidence-db.mjs
import { neon } from '@neondatabase/serverless';
const sql = neon(process.env.DATABASE_URL);
const tables = await sql`SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name`;
console.log('TABLES:', tables.map(r => r.table_name).join(', '));
const counts = await sql`SELECT (SELECT count(*) FROM tenants) AS tenants, (SELECT count(*) FROM security_scans) AS scans, (SELECT count(*) FROM questionnaire_answers) AS answers, (SELECT count(*) FROM compliance_tasks) AS tasks`;
console.log('COUNTS:', JSON.stringify(counts[0]));
const audits = await sql`SELECT tenant_id, action, resource_type, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 10`;
console.log('AUDIT_ROWS:', JSON.stringify(audits));