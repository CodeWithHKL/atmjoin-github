import "dotenv/config";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Loads demo data into the DEV database (unlike vitest.integration.config.ts, which uses <database>_test).
// It reuses the integration setup so the real Server Actions run with a stand-in session.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./", import.meta.url)) } },
  test: {
    environment: "node",
    // Always print the fill command's summary
    reporters: ["default"],
    silent: false,
    include: ["scripts/demo-data.demo.ts", "scripts/demo-documents.demo.ts", "scripts/demo-bulk.demo.ts", "scripts/demo-showcase.demo.ts", "scripts/demo-panel.demo.ts", "scripts/demo-panel-fill.demo.ts", "scripts/demo-realistic.demo.ts"],
    setupFiles: ["tests/integration/setup.ts"],
    testTimeout: 300_000,
  },
});
