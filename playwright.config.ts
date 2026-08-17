import { defineConfig } from "@playwright/test";

// Runs against the dev database seeded with `npm run db:seed` (demo accounts, fake data).
export default defineConfig({
  testDir: "./tests/e2e",
  // The dev server compiles pages on first request, so many parallel workers cause timeouts
  workers: 2,
  use: { baseURL: "http://localhost:3100" },
  webServer: {
    command: "npx next dev -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
