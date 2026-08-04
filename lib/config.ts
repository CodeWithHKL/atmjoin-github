// Unconfirmed ATM rules live here as constants so they are easy to change.
// Default for the application cap; a super admin can override it in the app (lib/settings.ts).
export const MAX_ACTIVE_APPLICATIONS = 2;

// PROPOSED: waitlist depth equals the quota (W = N).
export function waitlistDepth(quota: number): number {
  return quota;
}

export const LOGIN_RATE_LIMIT = {
  maxFailures: 5,
  windowMinutes: 15,
} as const;

export const PASSWORD_MIN_LENGTH = 10;
export const BCRYPT_ROUNDS = 12;
export const TIME_ZONE = "Asia/Kuala_Lumpur";

// PROPOSED: unconfirmed in the real process. Date-only, counted from selection or promotion.
export const OFFER_WINDOW_DAYS = 14;
