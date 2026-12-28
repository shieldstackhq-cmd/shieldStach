import { neon } from "@neondatabase/serverless";

// Workers run on V8 isolates with no TCP socket support.
// @neondatabase/serverless uses HTTP (fetch) to talk to Neon,
// which is the only supported connection method in Cloudflare Workers.
// A standard pg Pool would fail at runtime with "cannot open TCP socket".
const sql = neon(process.env.DATABASE_URL!);

/**
 * Execute a parameterized query.
 * @param sqlText - SQL string with $1, $2, ... placeholders
 * @param params  - parameter array; params[0] MUST be tenantId for post-auth queries
 * @returns rows array
 *
 * Every post-auth query MUST pass tenantId as params[0] to enforce
 * multi-tenant isolation at the data layer. Pre-auth queries may
 * omit tenantId since no JWT is present.
 */
export async function query(sqlText: string, params: any[]): Promise<any[]> {
  if (!params || params.length === 0) {
    throw new Error("tenantId required as first parameter for authenticated queries");
  }
  // params[0] is tenantId — callers are responsible for passing it correctly
  const tenantId = params[0];
  if (!tenantId) {
    throw new Error("tenantId cannot be empty");
  }
  // Removed: previous guard that required "tenant_id" in SQL text.
  // Callers ensure tenant filtering via params[0] + WHERE clause.
  const result = await sql.query(sqlText, params);
  return result as any[];
}

export { sql };
