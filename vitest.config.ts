import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/__tests__/**/*.test.ts", "client/__tests__/**/*.test.ts"],
    exclude: ["**/node_modules/**", "**/a11y.test.ts", "**/e2e.test.ts"],
  },
});
