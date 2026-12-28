import { neon } from '@neondatabase/serverless';
const url = process.env.DATABASE_URL;
if (!url) { console.log('No DATABASE_URL'); process.exit(1); }
const sql = neon(url);
async function run() {
  try {
    const cols = await sql`SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'tenants'`;
    console.log('TENANTS COLUMNS:');
    console.log(JSON.stringify(cols, null, 2));
    
    const userCols = await sql`SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = 'users'`;
    console.log('USERS COLUMNS:');
    console.log(JSON.stringify(userCols, null, 2));
  } catch (e) {
    console.log('ERROR:', e.message);
  }
  process.exit(0);
}
run();
