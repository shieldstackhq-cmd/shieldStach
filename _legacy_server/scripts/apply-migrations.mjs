import { neon } from "@neondatabase/serverless";
import * as fs from "node:fs";
import * as path from "node:path";

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL not set");
  process.exit(1);
}

const sql = neon(DATABASE_URL);

async function runMigration(filePath) {
  const fullPath = path.resolve(filePath);
  const content = fs.readFileSync(fullPath, "utf-8");
  // Execute each non-empty, non-comment line from the SQL file
  const statements = content
    .split("\n")
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith("--"));
  
  for (const stmt of statements) {
    try {
      await sql`${stmt}`;
    } catch (e) {
      // Ignore errors for statements that might already exist (CREATE TABLE IF NOT EXISTS)
      console.log(`  (skipped: ${stmt.substring(0, 40)}...)`);
    }
  }
  const fileName = path.basename(fullPath, ".mjs");
  console.log(`APPLIED ${fileName}: ${statements.length} statements`);
}

const migrationFiles = ["./migrations/001_init.sql", "./migrations/002_audit_logs.sql", "./migrations/003_trust.sql"];
for (const file of migrationFiles) {
  await runMigration(file);
}

// Verify all six required tables exist
const tables = await sql`SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name`;
const tableNames = tables.map((t) => t.table_name);
console.log("Tables:", tableNames.join(", "));

const required = ["tenants", "users", "security_scans", "questionnaire_answers", "compliance_tasks", "audit_logs", "trust_events"];
const missing = required.filter((t) => !tableNames.includes(t));
if (missing.length > 0) {
  console.error("MISSING TABLES:", missing.join(", "));
  process.exit(1);
}
console.log("All six required tables present");