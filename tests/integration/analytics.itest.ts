import { beforeEach, describe, expect, it } from "vitest";
import { createIntake, publishIntake } from "@/app/actions/intake";
import { prisma } from "@/lib/db";
import { getBranchAnalytics, getIntakeAnalytics } from "@/lib/queries/analytics";
import { applyConfirmed, createApplicant, createRecruiter, intakeInput, resetDatabase, signInAs } from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});

async function publishedIntake(recruiterId: string, title: string) {
  signInAs(recruiterId);
  const created = await createIntake(intakeInput({ title }), { acknowledgeOverlap: true });
  if (!created.ok) throw new Error(`create failed: ${created.error}`);
  await publishIntake(created.intakeId);
  return created.intakeId;
}

async function applyAs(tag: string, intakeId: string) {
  const applicant = await createApplicant(tag);
  signInAs(applicant.id);
  const result = await applyConfirmed(intakeId);
  if (!result.ok) throw new Error(`apply failed: ${result.error}`);
  return result.applicationId;
}

describe("intake analytics", () => {
  it("counts applications, the funnel and the daily series for one intake", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intakeId = await publishedIntake(recruiter.id, "Counted drive");
    const first = await applyAs("a1", intakeId);
    await applyAs("a2", intakeId);
    await applyAs("a3", intakeId);

    await prisma.stageResult.updateMany({ where: { applicationId: first, stage: "VERIFICATION" }, data: { outcome: "PASSED" } });
    const withdrawn = await applyAs("a4", intakeId);
    await prisma.application.update({ where: { id: withdrawn }, data: { status: "WITHDRAWN" } });

    signInAs(recruiter.id);
    const analytics = await getIntakeAnalytics(intakeId);
    expect(analytics).not.toBeNull();
    expect(analytics?.applications.total).toBe(4);
    expect(analytics?.applications.byStatus).toMatchObject({ IN_PROGRESS: 3, WITHDRAWN: 1 });
    // The withdrawn applicant is not part of the funnel
    expect(analytics?.funnel[0]).toMatchObject({ stage: "VERIFICATION", reached: 3 });
    expect(analytics?.funnel[0].outcomes).toMatchObject({ PASSED: 1, PENDING: 2 });
    expect(analytics?.funnel[1].reached).toBe(0);
    expect(analytics?.daily.at(-1)?.cumulative).toBe(4);
  });

  it("derives lapsed offers and places held from the deadline", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intakeId = await publishedIntake(recruiter.id, "Offer drive");
    const accepted = await applyAs("a1", intakeId);
    const lapsed = await applyAs("a2", intakeId);
    const pending = await applyAs("a3", intakeId);
    const data = (offerResponse: "ACCEPTED" | "PENDING", offerDeadline: string) => ({
      status: "SELECTED" as const,
      offerResponse,
      offerDeadline: new Date(offerDeadline),
    });
    await prisma.application.update({ where: { id: accepted }, data: data("ACCEPTED", "2000-01-01") });
    await prisma.application.update({ where: { id: lapsed }, data: data("PENDING", "2000-01-01") });
    await prisma.application.update({ where: { id: pending }, data: data("PENDING", "2099-01-01") });

    signInAs(recruiter.id);
    const analytics = await getIntakeAnalytics(intakeId);
    expect(analytics?.applications.offers).toEqual({ PENDING: 1, ACCEPTED: 1, DECLINED: 0, NO_RESPONSE: 1 });
    expect(analytics?.applications.placesHeld).toBe(2);
  });

  it("gives another branch's recruiter nothing for the intake", async () => {
    const army = await createRecruiter("ARMY");
    const intakeId = await publishedIntake(army.id, "Army only");
    const navy = await createRecruiter("NAVY");
    signInAs(navy.id);
    expect(await getIntakeAnalytics(intakeId)).toBeNull();
  });

  it("holds counts only, with no personal fields in the result", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intakeId = await publishedIntake(recruiter.id, "Private drive");
    await applyAs("a1", intakeId);
    signInAs(recruiter.id);
    const json = JSON.stringify(await getIntakeAnalytics(intakeId));
    expect(json).not.toMatch(/icNumber|fullName|a1@test\.local|doctorNote|Applicant a1/);
  });
});

describe("branch analytics", () => {
  it("covers only the recruiter's own branch and pages the intakes", async () => {
    const army = await createRecruiter("ARMY");
    const armyIntake = await publishedIntake(army.id, "Army drive");
    await applyAs("a1", armyIntake);
    const navy = await createRecruiter("NAVY");
    const navyIntake = await publishedIntake(navy.id, "Navy drive");
    await applyAs("a2", navyIntake);
    await applyAs("a3", navyIntake);

    signInAs(army.id);
    // The test intakes open in 2000, so every year is asked for
    const analytics = await getBranchAnalytics({ year: "all" });
    expect(analytics.intakesByStatus).toEqual({ DRAFT: 0, PUBLISHED: 1, COMPLETED: 0, CANCELLED: 0 });
    expect(analytics.applications.total).toBe(1);
    expect(analytics.intakes.items.map((row) => row.title)).toEqual(["Army drive"]);
    expect(analytics.intakes.items[0]).toMatchObject({ applications: 1, selected: 0 });
    expect(analytics.intakes.total).toBe(1);

    signInAs(navy.id);
    expect((await getBranchAnalytics({ year: "all" })).applications.total).toBe(2);
  });

  it("splits the intake table into pages of ten", async () => {
    const recruiter = await createRecruiter("ARMY");
    for (let index = 1; index <= 12; index += 1) {
      await publishedIntake(recruiter.id, `Drive ${String(index).padStart(2, "0")}`);
    }
    signInAs(recruiter.id);
    const first = await getBranchAnalytics({ page: 1, year: "all" });
    const second = await getBranchAnalytics({ page: 2, year: "all" });
    expect(first.intakes).toMatchObject({ total: 12, pageCount: 2 });
    expect(first.intakes.items).toHaveLength(10);
    expect(second.intakes.items).toHaveLength(2);
  });

  it("shows one year at a time, by the year each intake opened, defaulting to this year", async () => {
    const recruiter = await createRecruiter("ARMY");
    const old = await publishedIntake(recruiter.id, "Old drive");
    await applyAs("o1", old);
    const current = await publishedIntake(recruiter.id, "Current drive");
    await applyAs("c1", current);
    await applyAs("c2", current);
    // Open the second one this year (Malaysia time); intakeInput opens in 2000
    const thisYear = Number(
      new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur", year: "numeric" }).format(new Date()),
    );
    await prisma.intake.update({ where: { id: current }, data: { opensAt: new Date(Date.UTC(thisYear, 0, 15)) } });

    signInAs(recruiter.id);
    const byDefault = await getBranchAnalytics({});
    expect(byDefault.year).toBe(thisYear);
    expect(byDefault.intakes.items.map((row) => row.title)).toEqual(["Current drive"]);
    expect(byDefault.applications.total).toBe(2);
    expect(byDefault.years).toEqual([thisYear, 2000]);

    const in2000 = await getBranchAnalytics({ year: "2000" });
    expect(in2000.intakes.items.map((row) => row.title)).toEqual(["Old drive"]);
    expect(in2000.applications.total).toBe(1);
    expect(in2000.intakesByStatus.PUBLISHED).toBe(1);

    expect((await getBranchAnalytics({ year: "all" })).applications.total).toBe(3);
    // Junk falls back to this year
    expect((await getBranchAnalytics({ year: "abc" })).year).toBe(thisYear);
  });

  it("counts each application on its Malaysia calendar day and each intake in its Malaysia year", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intake = await publishedIntake(recruiter.id, "Early hours drive");
    await applyAs("e1", intake);
    // 02:00 on 1 March 2026 in Malaysia is still 28 February in UTC
    await prisma.application.updateMany({ where: { intakeId: intake }, data: { appliedAt: new Date("2026-02-28T18:00:00Z") } });

    signInAs(recruiter.id);
    const analytics = await getBranchAnalytics({ year: "all" });
    expect(analytics.daily[0]).toMatchObject({ day: "2026-03-01", count: 1 });
    // intakeInput opens at 00:00 on 1 January 2000, Malaysia time (31 December 1999 in UTC)
    expect(analytics.years).toContain(2000);
    expect(analytics.years).not.toContain(1999);
  });
});
