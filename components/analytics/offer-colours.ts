import type { OfferState } from "@/lib/analytics";

// Offer answers keep the same colour wherever they are charted
export const OFFER_COLOUR: Record<OfferState, string> = {
  PENDING: "var(--viz-series)",
  ACCEPTED: "var(--viz-good)",
  DECLINED: "var(--viz-critical)",
  NO_RESPONSE: "var(--viz-neutral)",
};

export const OFFER_ORDER: OfferState[] = ["PENDING", "ACCEPTED", "DECLINED", "NO_RESPONSE"];

export const percent = (rate: number | null, none = "-") => (rate === null ? none : `${Math.round(rate * 100)}%`);
