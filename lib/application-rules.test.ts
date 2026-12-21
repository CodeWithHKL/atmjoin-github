import { describe, expect, it } from "vitest";
import {
  canApplyUnderCap,
  checkOfferResponse,
  countActiveApplications,
  freePlaces,
  canWithdraw,
  effectiveOffer,
  isActiveApplication,
  type ApplicationFacts,
} from "@/lib/application-rules";

const base: ApplicationFacts = {
  status: "IN_PROGRESS",
  currentStage: "VERIFICATION",
  offerResponse: null,
  offerDeadline: null,
};
const selected = (overrides: Partial<ApplicationFacts>): ApplicationFacts => ({
  ...base,
  status: "SELECTED",
  currentStage: "INTERVIEW",
  offerResponse: "PENDING",
  offerDeadline: "2027-05-10",
  ...overrides,
});

describe("effectiveOffer", () => {
  it("keeps PENDING through the whole deadline day", () => {
    expect(effectiveOffer(selected({}), "2027-05-10")).toBe("PENDING");
  });
  it("derives NO_RESPONSE the day after the deadline", () => {
    expect(effectiveOffer(selected({}), "2027-05-11")).toBe("NO_RESPONSE");
  });
  it("does not override an actual response", () => {
    expect(effectiveOffer(selected({ offerResponse: "ACCEPTED" }), "2027-06-01")).toBe("ACCEPTED");
  });
});

describe("isActiveApplication", () => {
  it("counts in-progress applications and held offers", () => {
    expect(isActiveApplication(base, "2027-01-01")).toBe(true);
    expect(isActiveApplication(selected({}), "2027-05-10")).toBe(true);
    expect(isActiveApplication(selected({ offerResponse: "ACCEPTED" }), "2027-09-01")).toBe(true);
  });
  it("frees places on decline, lapse, rejection and withdrawal", () => {
    expect(isActiveApplication(selected({ offerResponse: "DECLINED" }), "2027-05-01")).toBe(false);
    expect(isActiveApplication(selected({}), "2027-05-11")).toBe(false);
    expect(isActiveApplication({ ...base, status: "REJECTED" }, "2027-01-01")).toBe(false);
    expect(isActiveApplication({ ...base, status: "WITHDRAWN" }, "2027-01-01")).toBe(false);
  });
});

describe("countActiveApplications", () => {
  it("counts applications in progress and offers still held, and nothing that has ended", () => {
    const offer = (offerResponse: ApplicationFacts["offerResponse"]) =>
      selected({ offerResponse, offerDeadline: "2027-01-10" });
    const all = [
      base,
      offer("PENDING"),
      offer("ACCEPTED"),
      offer("DECLINED"),
      { ...base, status: "REJECTED" as const },
      { ...base, status: "WITHDRAWN" as const },
    ];
    expect(countActiveApplications(all, "2027-01-10")).toBe(3);
    // The unanswered offer has expired
    expect(countActiveApplications(all, "2027-01-11")).toBe(2);
    expect(countActiveApplications([], "2027-01-10")).toBe(0);
  });
});

describe("canApplyUnderCap", () => {
  it("blocks at the cap and ignores inactive applications", () => {
    expect(canApplyUnderCap([base, base], "2027-01-01", 2)).toBe(false);
    expect(canApplyUnderCap([base, { ...base, status: "WITHDRAWN" }], "2027-01-01", 2)).toBe(true);
  });
});

describe("canWithdraw", () => {
  it("is allowed only before the interview stage", () => {
    expect(canWithdraw({ status: "IN_PROGRESS", currentStage: "PHYSICAL" })).toBe(true);
    expect(canWithdraw({ status: "IN_PROGRESS", currentStage: "INTERVIEW" })).toBe(false);
    expect(canWithdraw({ status: "REJECTED", currentStage: "APTITUDE" })).toBe(false);
  });
});

describe("places and offer responses", () => {
  const quota = 3;
  it("counts only selected applications with a live or accepted offer as holding a place", () => {
    const apps = [
      selected({}),
      selected({ offerResponse: "ACCEPTED" }),
      selected({ offerResponse: "DECLINED" }),
      { ...base, status: "REJECTED" as const },
      { ...base, status: "WITHDRAWN" as const },
    ];
    expect(freePlaces(apps, quota, "2027-05-10")).toBe(1);
    // After the deadline the unanswered offer lapses and frees its place; the accepted one stays.
    expect(freePlaces(apps, quota, "2027-05-11")).toBe(2);
  });
  it("never reports negative free places", () => {
    expect(freePlaces([selected({}), selected({})], 1, "2027-05-01")).toBe(0);
  });
  it("lets an applicant answer once, in time", () => {
    expect(checkOfferResponse(selected({}), "2027-05-10")).toBeNull();
    expect(checkOfferResponse(selected({}), "2027-05-11")).toBe("DEADLINE_PASSED");
    expect(checkOfferResponse(selected({ offerResponse: "ACCEPTED" }), "2027-05-01")).toBe("ALREADY_RESPONDED");
    expect(checkOfferResponse(base, "2027-05-01")).toBe("NOT_SELECTED");
    expect(checkOfferResponse({ ...base, status: "REJECTED" }, "2027-05-01")).toBe("NOT_SELECTED");
  });
});
