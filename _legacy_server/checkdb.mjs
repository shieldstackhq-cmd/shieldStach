import { neon } from "@neondatabase/serverless";
const url = process.env.DATABASE_URL || "postgres://neondb_owner:REDACTED@ep-hidden-rain-12345678-region.us-east-2.aws.neon.tech/neondb?sslmode=require";
const sql = neon(url);
try {
  const r = await sql`SELECT column_name, table_name FROM information_schema.columns WHERE table_name IN ('alert_channels','alert_deliveries','tenant_keys','scan_credentials','vendors') ORDER BY table_name, column_name`;
  console.log(JSON.stringify(r, null, 2));
} catch (e) { console.error(e); }
