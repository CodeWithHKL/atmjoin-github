import "dotenv/config";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Integration tests run against a separate database so the dev data is never touched.
function testDatabaseUrl(): string {
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error("DATABASE_URL is not set");
  const url = new URL(base);
  url.pathname = `${url.pathname}_test`;
  return url.toString();
}

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/integration/**/*.itest.ts"],
    globalSetup: ["tests/integration/global-setup.ts"],
    setupFiles: ["tests/integration/setup.ts"],
    env: {
      DATABASE_URL: testDatabaseUrl(),
      AUTH_SECRET: "test-secret-test-secret-test-secret",
      STORAGE_DIR: path.join(tmpdir(), "atmjoin-test-storage"),
    },
    // One shared database, so run files and tests one at a time.
    fileParallelism: false,
    testTimeout: 30_000,
  },
});
