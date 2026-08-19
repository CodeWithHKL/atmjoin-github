import { defineConfig } from "@playwright/test";

// next dev allows one server per project folder, so set E2E_PORT=3000 to reuse a dev server that is already running
const port = process.env.E2E_PORT ?? "3100";

// Runs against the dev database seeded with `npm run db:seed` (demo accounts, fake data).
export default defineConfig({
  testDir: "./tests/e2e",
  // The dev server compiles pages on first request, so many parallel workers cause timeouts
  workers: 2,
  use: { baseURL: `http://localhost:${port}` },
  webServer: {
    command: `npx next dev -p ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
