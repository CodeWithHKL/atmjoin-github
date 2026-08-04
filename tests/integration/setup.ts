import { vi } from "vitest";

// The acting user for the next action call. The real authz code still runs; only the
// session lookup is replaced, so DB re-reads and branch scoping are exercised for real.
// Lives on globalThis so the mock factory and the test helpers share one value.
const state = globalThis as unknown as { __testSessionUserId?: string | null };
state.__testSessionUserId = null;

vi.mock("@/auth", () => ({
  auth: async () => (state.__testSessionUserId ? { user: { id: state.__testSessionUserId } } : null),
}));
