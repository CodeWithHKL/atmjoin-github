import type { ApplicationStatus, OfferResponse, Stage } from "@/generated/prisma/enums";

export interface ApplicationFacts {
  status: ApplicationStatus;
  currentStage: Stage;
  offerResponse: OfferResponse | null;
  /** YYYY-MM-DD, inclusive: the offer stays open until the end of this day. */
  offerDeadline: string | null;
}

/** PENDING past its deadline reads as NO_RESPONSE. Derived, never stored. */
export function effectiveOffer(
  application: Pick<ApplicationFacts, "offerResponse" | "offerDeadline">,
  today: string,
): OfferResponse | "NO_RESPONSE" | null {
  if (application.offerResponse === "PENDING" && application.offerDeadline && today > application.offerDeadline) {
    return "NO_RESPONSE";
  }
  return application.offerResponse;
}

// PROPOSED definition of "active" for the application cap.
export function isActiveApplication(application: ApplicationFacts, today: string): boolean {
  switch (application.status) {
    case "IN_PROGRESS":
      return true;
    case "SELECTED": {
      const offer = effectiveOffer(application, today);
      return offer === "PENDING" || offer === "ACCEPTED";
    }
    case "REJECTED":
    case "WITHDRAWN":
      return false;
  }
}

export function countActiveApplications(existing: readonly ApplicationFacts[], today: string): number {
  return existing.filter((application) => isActiveApplication(application, today)).length;
}

export function canApplyUnderCap(
  existing: readonly ApplicationFacts[],
  today: string,
  cap: number,
): boolean {
  return countActiveApplications(existing, today) < cap;
}

/** Withdrawing is allowed while still in progress and before the interview stage. */
export function canWithdraw(application: Pick<ApplicationFacts, "status" | "currentStage">): boolean {
  return application.status === "IN_PROGRESS" && application.currentStage !== "INTERVIEW";
}

/** A place is held by a SELECTED application whose offer is still PENDING or ACCEPTED. */
export function holdsPlace(application: ApplicationFacts, today: string): boolean {
  if (application.status !== "SELECTED") return false;
  const offer = effectiveOffer(application, today);
  return offer === "PENDING" || offer === "ACCEPTED";
}

export function freePlaces(applications: readonly ApplicationFacts[], quota: number, today: string): number {
  const held = applications.filter((application) => holdsPlace(application, today)).length;
  return Math.max(0, quota - held);
}

export type OfferResponseError = "NOT_SELECTED" | "ALREADY_RESPONDED" | "DEADLINE_PASSED";

/** An applicant can answer once, while selected and before the deadline day ends. */
export function checkOfferResponse(application: ApplicationFacts, today: string): OfferResponseError | null {
  if (application.status !== "SELECTED" || application.offerResponse === null) return "NOT_SELECTED";
  if (application.offerResponse !== "PENDING") return "ALREADY_RESPONDED";
  if (effectiveOffer(application, today) === "NO_RESPONSE") return "DEADLINE_PASSED";
  return null;
}
