import { beforeEach, describe, expect, it } from "vitest";
import { applyToIntake } from "@/app/actions/application";
import { createIntake, publishIntake } from "@/app/actions/intake";
import type { Branch } from "@/generated/prisma/enums";
import { fromMalaysiaDateTime } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { getCrossBranchMetrics } from "@/lib/queries/admin";
import { getAdminAnalytics } from "@/lib/queries/admin-analytics";
import { yearRange } from "@/lib/year-selection";
import type { IntakeInput } from "@/lib/validation/intake";
import { createApplicant, createRecruiter, createSuperAdmin, intakeInput, resetDatabase, signInAs } from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});

async function branchWithApplicants(branch: Branch, applicants: number, quota: number) {
  const recruiter = await createRecruiter(branch);
  signInAs(recruiter.id);
  const created = await createIntake(intakeInput({ title: `${branch} drive`, quota }), { acknowledgeOverlap: true });
  if (!created.ok) throw new Error(`create failed: ${created.error}`);
  await publishIntake(created.intakeId);
  for (let index = 1; index <= applicants; index += 1) {
    const applicant = await createApplicant(`${branch.toLowerCase()}${index}`);
    signInAs(applicant.id);
    const result = await applyToIntake(created.intakeId);
    if (!result.ok) throw new Error(`apply failed: ${result.error}`);
  }
  return created.intakeId;
}

describe("super admin analytics", () => {
  it("covers every branch by default and only the chosen ones when filtered", async () => {
    await branchWithApplicants("ARMY", 2, 10);
    await branchWithApplicants("NAVY", 1, 5);
    await branchWithApplicants("AIR_FORCE", 3, 20);
    const admin = await createSuperAdmin();
    signInAs(admin.id);

    const all = await getAdminAnalytics({ year: "all" });
    expect(all.selected).toEqual(["ARMY", "NAVY", "AIR_FORCE"]);
    expect(all.slices.map((slice) => [slice.branch, slice.applications.total, slice.quota])).toEqual([
      ["ARMY", 2, 10],
      ["NAVY", 1, 5],
      ["AIR_FORCE", 3, 20],
    ]);

    const two = await getAdminAnalytics({ branches: "ARMY,AIR_FORCE", year: "all" });
    expect(two.slices.map((slice) => slice.branch)).toEqual(["ARMY", "AIR_FORCE"]);
    expect(two.dailyMerged.at(-1)).toMatchObject({ ARMY: 2, AIR_FORCE: 3 });
    expect(two.dailyMerged.at(-1)).not.toHaveProperty("NAVY");

    const one = await getAdminAnalytics({ branches: "NAVY", year: "all" });
    expect(one.slices).toHaveLength(1);
    expect(one.slices[0].funnel[0]).toMatchObject({ stage: "VERIFICATION", reached: 1 });
  });

  it("ignores junk in the filter and shows every branch", async () => {
    const admin = await createSuperAdmin();
    signInAs(admin.id);
    expect((await getAdminAnalytics({ branches: "MOON", year: "all" })).selected).toEqual(["ARMY", "NAVY", "AIR_FORCE"]);
  });

  it("refuses recruiters and applicants, and holds counts only", async () => {
    await branchWithApplicants("ARMY", 1, 10);
    const admin = await createSuperAdmin();
    signInAs(admin.id);
    const json = JSON.stringify(await getAdminAnalytics({ year: "all" }));
    expect(json).not.toMatch(/icNumber|fullName|@test\.local|doctorNote|Applicant/);

    const recruiter = await prisma.user.findFirstOrThrow({ where: { role: "recruiter" } });
    signInAs(recruiter.id);
    await expect(getAdminAnalytics(undefined)).rejects.toThrow();
    const applicant = await createApplicant("outsider");
    signInAs(applicant.id);
    await expect(getAdminAnalytics(undefined)).rejects.toThrow();
  });
});

describe("super admin analytics by year", () => {
  // Applications can only be made while an intake is open, so each intake is moved into its year afterwards
  async function intakeOpenedAt(
    branch: Branch,
    title: string,
    opensAt: string,
    applicants: number,
    overrides: Partial<IntakeInput> = {},
  ) {
    const recruiter = await createRecruiter(branch, `${branch.toLowerCase()}-${title}`);
    signInAs(recruiter.id);
    const created = await createIntake(intakeInput({ title, ...overrides }), { acknowledgeOverlap: true });
    if (!created.ok) throw new Error(`create failed: ${created.error}`);
    await publishIntake(created.intakeId);
    for (let index = 1; index <= applicants; index += 1) {
      const applicant = await createApplicant(`${title}-${index}`.replaceAll(" ", ""));
      signInAs(applicant.id);
      const result = await applyToIntake(created.intakeId);
      if (!result.ok) throw new Error(`apply failed: ${result.error}`);
    }
    await prisma.intake.update({
      where: { id: created.intakeId },
      data: { opensAt: fromMalaysiaDateTime(opensAt), closesAt: fromMalaysiaDateTime("2030-01-01T00:00") },
    });
  }

  it("counts an intake in the year it opens, in Malaysia time", async () => {
    await intakeOpenedAt("ARMY", "Old drive", "2025-06-01T00:00", 1);
    await intakeOpenedAt("ARMY", "Late December", "2026-12-31T23:30", 2);
    await intakeOpenedAt("ARMY", "New Year", "2027-01-01T00:00", 4);
    const admin = await createSuperAdmin();
    signInAs(admin.id);

    const total = async (year: unknown) => (await getAdminAnalytics({ branches: "ARMY", year })).slices[0].applications.total;
    expect(await total("2025")).toBe(1);
    expect(await total("2026")).toBe(2);
    expect(await total("2027")).toBe(4);
    expect(await total("all")).toBe(7);
    expect(await total("2024")).toBe(0);
  });

  it("defaults to the current year and keeps the picker's list newest first with this year always in it", async () => {
    await intakeOpenedAt("ARMY", "Last year", "2025-06-01T00:00", 1);
    await intakeOpenedAt("ARMY", "This year", "2026-03-01T00:00", 2);
    const admin = await createSuperAdmin();
    signInAs(admin.id);

    const clock = () => new Date("2026-06-01T04:00:00Z");
    const byDefault = await getAdminAnalytics({ branches: "ARMY" }, clock);
    expect(byDefault.year).toBe(2026);
    expect(byDefault.slices[0].applications.total).toBe(2);
    expect(byDefault.years).toEqual([2026, 2025]);

    // Junk falls back to the current year
    expect((await getAdminAnalytics({ branches: "ARMY", year: "twenty" }, clock)).year).toBe(2026);
    // A year with no intakes yet is still offered when it is the current one
    const later = await getAdminAnalytics({}, () => new Date("2028-02-01T04:00:00Z"));
    expect(later.years[0]).toBe(2028);
    // A year picked from a link is listed even when nothing opened in it, so the dropdown matches the page
    expect((await getAdminAnalytics({ year: "2031" }, clock)).years).toEqual([2031, 2026, 2025]);
    expect((await getAdminAnalytics({ year: "all" }, clock)).years).toEqual([2026, 2025]);
  });

  it("applies the year to the count lists too", async () => {
    await intakeOpenedAt("ARMY", "Old drive", "2025-06-01T00:00", 1);
    await intakeOpenedAt("ARMY", "This year", "2026-03-01T00:00", 2);
    const admin = await createSuperAdmin();
    signInAs(admin.id);

    expect((await getCrossBranchMetrics(yearRange(2025))).ARMY.applicationsByStatus.IN_PROGRESS).toBe(1);
    expect((await getCrossBranchMetrics(yearRange(2026))).ARMY.intakesByStatus.PUBLISHED).toBe(1);
    expect((await getCrossBranchMetrics()).ARMY.applicationsByStatus.IN_PROGRESS).toBe(3);
  });
});

describe("super admin analytics by track", () => {
  const enlistment = { track: "ENLISTMENT", minEducation: "SPM", minCgpa: null } as const;

  // The same helper as the year tests, with an intake of another track
  async function twoTracks() {
    const recruiter = await createRecruiter("ARMY", "army-tracks");
    signInAs(recruiter.id);
    const make = async (title: string, applicants: number, overrides: Partial<IntakeInput>) => {
      const created = await createIntake(intakeInput({ title, ...overrides }), { acknowledgeOverlap: true });
      if (!created.ok) throw new Error(`create failed: ${created.error}`);
      await publishIntake(created.intakeId);
      for (let index = 1; index <= applicants; index += 1) {
        const applicant = await createApplicant(`${title}-${index}`.replaceAll(" ", ""));
        signInAs(applicant.id);
        const result = await applyToIntake(created.intakeId);
        if (!result.ok) throw new Error(`apply failed: ${result.error}`);
      }
      signInAs(recruiter.id);
    };
    await make("Officer drive", 1, {});
    await make("Enlistment drive", 2, enlistment);
    const admin = await createSuperAdmin();
    signInAs(admin.id);
  }

  it("separates intakes by track, and counts both when no track is chosen", async () => {
    await twoTracks();
    const total = async (track: unknown) =>
      (await getAdminAnalytics({ branches: "ARMY", year: "all", track })).slices[0].applications.total;

    expect(await total("OFFICER")).toBe(1);
    expect(await total("ENLISTMENT")).toBe(2);
    expect(await total("SPECIALIST")).toBe(0);
    expect(await total(undefined)).toBe(3);
    expect(await total("PILOT")).toBe(3);
  });

  it("returns the chosen track and applies it to intake counts and quota", async () => {
    await twoTracks();
    const officer = await getAdminAnalytics({ branches: "ARMY", year: "all", track: "OFFICER" });
    expect(officer.track).toBe("OFFICER");
    expect(officer.slices[0].intakesByStatus.PUBLISHED).toBe(1);
    expect((await getAdminAnalytics({ branches: "ARMY", year: "all" })).track).toBe("all");
  });

  it("applies the track to the count lists too", async () => {
    await twoTracks();
    const metrics = (tracks?: ("OFFICER" | "ENLISTMENT" | "SPECIALIST")[]) => getCrossBranchMetrics(yearRange("all"), tracks);
    expect((await metrics(["OFFICER"])).ARMY.applicationsByStatus.IN_PROGRESS).toBe(1);
    expect((await metrics(["ENLISTMENT"])).ARMY.intakesByStatus.PUBLISHED).toBe(1);
    expect((await metrics()).ARMY.applicationsByStatus.IN_PROGRESS).toBe(3);
  });
});
