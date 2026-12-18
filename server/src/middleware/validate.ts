import { Hono } from "hono";
import { z } from "zod";

export const validate = (schema: z.ZodObject<any, any>) => {
  return async (c: any, next: () => Promise<void>) => {
    try {
      const body = await c.req.json();
      const result = schema.safeParse(body);
      if (!result.success) {
        return c.json({ error: "Invalid input", details: result.error.format() }, 400);
      }
      c.set("validatedBody", result.data);
      await next();
    } catch (e) {
      return c.json({ error: "Invalid JSON" }, 400);
    }
  };
};
