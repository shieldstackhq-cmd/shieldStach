import { neon } from '@neondatabase/serverless';
const url = process.env.DATABASE_URL;
console.log('DATABASE_URL:', url);
console.log('URL type:', typeof url);
if (url) {
  try {
    const sql = neon(url);
    const result = await sql`SELECT 1+1 as result`;
    console.log('Neon connection works, result:', result);
  } catch (e) {
    console.log('Neon connection error:', e.message);
  }
} else {
  console.log('DATABASE_URL is not set');
}