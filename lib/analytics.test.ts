import { describe, expect, it } from "vitest";
import { buildFunnel, buildRejections, dailySeries, mergeDailySeries, summarizeApplications } from "@/lib/analytics";

describe("summarizeApplications", () => {
  it("counts statuses and derives no-response from the deadline", () => {
    const summary = summarizeApplications(
      [
        { status: "IN_PROGRESS", offerResponse: null, offerDeadline: null, count: 4 },
        { status: "WITHDRAWN", offerResponse: null, offerDeadline: null, count: 1 },
        { status: "SELECTED", offerResponse: "ACCEPTED", offerDeadline: "2027-02-10", count: 2 },
        { status: "SELECTED", offerResponse: "PENDING", offerDeadline: "2027-02-20", count: 1 },
        { status: "SELECTED", offerResponse: "PENDING", offerDeadline: "2027-02-01", count: 3 },
        { status: "SELECTED", offerResponse: "DECLINED", offerDeadline: "2027-02-10", count: 1 },
      ],
      "2027-02-15",
    );
    expect(summary.total).toBe(12);
    expect(summary.byStatus).toMatchObject({ IN_PROGRESS: 4, WITHDRAWN: 1, SELECTED: 7 });
    expect(summary.offers).toEqual({ PENDING: 1, ACCEPTED: 2, DECLINED: 1, NO_RESPONSE: 3 });
    // Accepted and still-pending offers hold a place; declined and lapsed ones do not
    expect(summary.placesHeld).toBe(3);
  });

  it("keeps the deadline day itself pending", () => {
    const summary = summarizeApplications(
      [{ status: "SELECTED", offerResponse: "PENDING", offerDeadline: "2027-02-15", count: 2 }],
      "2027-02-15",
    );
    expect(summary.offers.PENDING).toBe(2);
    expect(summary.offers.NO_RESPONSE).toBe(0);
  });

  it("is all zeros for an intake with no applications", () => {
    const summary = summarizeApplications([], "2027-02-15");
    expect(summary.total).toBe(0);
    expect(summary.placesHeld).toBe(0);
  });
});

describe("buildFunnel", () => {
  it("lists all five stages in order, with zeros where nobody has arrived", () => {
    const funnel = buildFunnel([
      { stage: "VERIFICATION", outcome: "PASSED", count: 8 },
      { stage: "VERIFICATION", outcome: "FAILED", count: 2 },
      { stage: "APTITUDE", outcome: "PENDING", count: 5 },
      { stage: "APTITUDE", outcome: "PASSED", count: 3 },
    ]);
    expect(funnel.map((row) => row.stage)).toEqual(["VERIFICATION", "APTITUDE", "MEDICAL", "PHYSICAL", "INTERVIEW"]);
    expect(funnel[0]).toMatchObject({ reached: 10, passRate: 0.8 });
    expect(funnel[1]).toMatchObject({ reached: 8, passRate: 1 });
    expect(funnel[2]).toMatchObject({ reached: 0, passRate: null });
  });

  it("has no pass rate while nobody is decided", () => {
    const funnel = buildFunnel([{ stage: "VERIFICATION", outcome: "PENDING", count: 4 }]);
    expect(funnel[0].passRate).toBeNull();
  });
});

describe("buildRejections", () => {
  it("puts a rejection with no stage under final selection", () => {
    const rows = buildRejections([
      { stage: "MEDICAL", count: 2 },
      { stage: null, count: 5 },
    ]);
    expect(rows.find((row) => row.point === "MEDICAL")?.count).toBe(2);
    expect(rows.find((row) => row.point === "FINAL_SELECTION")?.count).toBe(5);
    expect(rows).toHaveLength(6);
  });
});

describe("dailySeries", () => {
  it("fills empty days and accumulates", () => {
    const series = dailySeries(
      [
        { day: "2027-01-05", count: 2 },
        { day: "2027-01-08", count: 3 },
      ],
      "2027-01-09",
    );
    expect(series.map((point) => point.day)).toEqual([
      "2027-01-05",
      "2027-01-06",
      "2027-01-07",
      "2027-01-08",
      "2027-01-09",
    ]);
    expect(series.map((point) => point.cumulative)).toEqual([2, 2, 2, 5, 5]);
  });

  it("is empty with no applications and crosses a month end", () => {
    expect(dailySeries([], "2027-01-09")).toEqual([]);
    const series = dailySeries([{ day: "2027-01-31", count: 1 }], "2027-02-02");
    expect(series.map((point) => point.day)).toEqual(["2027-01-31", "2027-02-01", "2027-02-02"]);
  });
});

describe("mergeDailySeries", () => {
  it("aligns groups on shared days, starting at 0 and carrying totals forward", () => {
    const rows = mergeDailySeries({
      ARMY: dailySeries([{ day: "2027-01-05", count: 2 }], "2027-01-07"),
      NAVY: dailySeries([{ day: "2027-01-06", count: 1 }], "2027-01-07"),
    });
    expect(rows).toEqual([
      { day: "2027-01-05", ARMY: 2, NAVY: 0 },
      { day: "2027-01-06", ARMY: 2, NAVY: 1 },
      { day: "2027-01-07", ARMY: 2, NAVY: 1 },
    ]);
  });
  it("is empty when no group has applications", () => {
    expect(mergeDailySeries({ ARMY: [], NAVY: [] })).toEqual([]);
  });
});
