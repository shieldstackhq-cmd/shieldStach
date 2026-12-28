import { Hono } from "hono";

export type SqlHandler = (query: string, values: unknown[]) => unknown | Promise<unknown>;

export function mockSql(handler: SqlHandler) {
  return (strings: TemplateStringsArray, ...values: unknown[]) => {
    return Promise.resolve(handler(strings.join(" "), values));
  };
}

export function mockContext(overrides: Record<string, unknown> = {}) {
  const vars = new Map<string, unknown>();
  return {
    get: (key: string) => vars.get(key),
    set: (key: string, value: unknown) => vars.set(key, value),
    json: (body: unknown, status = 200, headers: Record<string, string> = {}) =>
      new Response(JSON.stringify(body), {
        status,
        headers: { "content-type": "application/json", ...headers },
      }),
    ...overrides,
  };
}

export async function mockJwt(payload: {
  userId: string;
  tenantId: string;
  role: string;
  is_superadmin?: boolean;
  mfa_verified?: boolean;
}) {
  const { signJWT } = await import("../middleware/auth");
  return signJWT(payload);
}

export async function makeApp(
  path: string,
  router: unknown,
  opts: { auth?: boolean } = {}
) {
  const app = new Hono();
  if (opts.auth) {
    const { authMiddleware } = await import("../middleware/auth");
    app.use(`${path}/*`, authMiddleware);
  }
  app.route(path, router as Hono);
  return app;
}
