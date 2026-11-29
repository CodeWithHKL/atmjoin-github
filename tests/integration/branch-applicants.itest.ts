import { beforeEach, describe, expect, it } from "vitest";
import { createIntake, publishIntake } from "@/app/actions/intake";
import type { Track } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { APPLICATION_CAP_KEY } from "@/lib/settings";
import { currentMalaysiaYear } from "@/lib/year-selection";
import {
  getBranchApplicant,
  getBranchApplicantFilterOptions,
  listBranchApplicants,
} from "@/lib/queries/branch-applicants";
import {
  applyConfirmed,
  createApplicant,
  createRecruiter,
  intakeInput,
  resetDatabase,
  signInAs,
  withdrawConfirmed,
} from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});

async function openIntake(recruiterId: string, title: string, track: Track = "OFFICER") {
  signInAs(recruiterId);
  const created = await createIntake(
    intakeInput({
      title,
      track,
      ...(track === "ENLISTMENT" ? { minEducation: "SPM", minCgpa: null } : {}),
    }),
    {
      acknowledgeOverlap: true,
    },
  );
  if (!created.ok) throw new Error(`create failed: ${created.error}`);
  await publishIntake(created.intakeId);
  return created.intakeId;
}

async function apply(userId: string, intakeId: string) {
  signInAs(userId);
  const applied = await applyConfirmed(intakeId);
  if (!applied.ok) throw new Error(`apply failed: ${applied.error}`);
  return applied;
}

/** Army: two intakes. Ali applied to both (withdrew from the first, then reapplied there); Siti to one. Navy: Ali once. */
async function scenario() {
  // Ali holds three live applications at once, above the default cap of 2
  await prisma.systemSetting.create({ data: { key: APPLICATION_CAP_KEY, intValue: 5 } });
  const army = await createRecruiter("ARMY");
  const navy = await createRecruiter("NAVY");
  const officer = await openIntake(army.id, "Army Officer Drive");
  const enlistment = await openIntake(army.id, "Army Enlistment Drive", "ENLISTMENT");
  const navyIntake = await openIntake(navy.id, "Navy Officer Drive");
  const ali = await createApplicant("ali");
  const siti = await createApplicant("siti", { gender: "FEMALE" });
  await prisma.applicantProfile.update({
    where: { userId: ali.id },
    data: { fullName: "Ali bin Abu" },
  });
  await prisma.applicantProfile.update({
    where: { userId: siti.id },
    data: { fullName: "Siti Aminah" },
  });

  const first = await apply(ali.id, officer);
  await withdrawConfirmed(first.applicationId);
  await apply(ali.id, officer);
  const sitiApplied = await apply(siti.id, enlistment);
  const aliEnlistment = await apply(ali.id, enlistment);
  await apply(ali.id, navyIntake);
  return { army, navy, officer, enlistment, ali, siti, sitiApplied, aliEnlistment };
}

describe("the branch applicants list", () => {
  it("lists each person once, newest first, with their applications to this branch only", async () => {
    const { army, ali, aliEnlistment } = await scenario();
    signInAs(army.id);
    const page = await listBranchApplicants({});
    expect(page.total).toBe(2);
    expect(page.items.map((row) => [row.name, row.applicationCount])).toEqual([
      ["Ali bin Abu", 3],
      ["Siti Aminah", 1],
    ]);
    expect(page.items[0]).toMatchObject({
      applicantId: ali.profile!.id,
      latest: {
        applicationId: aliEnlistment.applicationId,
        intakeTitle: "Army Enlistment Drive",
        status: "IN_PROGRESS",
      },
    });
    // Names only: no IC number, phone or address in the list
    expect(JSON.stringify(page)).not.toContain(ali.profile!.icNumber);
  });

  it("filters by status, track, intake and year, showing the person's latest matching application", async () => {
    const { army, officer, enlistment } = await scenario();
    signInAs(army.id);
    const withdrawn = await listBranchApplicants({ status: "WITHDRAWN" });
    expect(
      withdrawn.items.map((row) => [row.name, row.latest.intakeTitle, row.latest.status]),
    ).toEqual([["Ali bin Abu", "Army Officer Drive", "WITHDRAWN"]]);
    expect((await listBranchApplicants({ track: "OFFICER" })).items.map((row) => row.name)).toEqual(
      ["Ali bin Abu"],
    );
    expect((await listBranchApplicants({ intakeId: enlistment })).total).toBe(2);
    expect((await listBranchApplicants({ intakeId: officer })).items[0].applicationCount).toBe(3);
    const thisYear = currentMalaysiaYear();
    expect((await listBranchApplicants({ year: thisYear })).total).toBe(2);
    expect((await listBranchApplicants({ year: 2001 })).total).toBe(0);
  });

  it("searches by part of a name, an application code, or a whole IC number only", async () => {
    const { army, siti, sitiApplied } = await scenario();
    signInAs(army.id);
    expect((await listBranchApplicants({ q: "amin" })).items.map((row) => row.name)).toEqual([
      "Siti Aminah",
    ]);
    expect(
      (await listBranchApplicants({ q: sitiApplied.code.toLowerCase() })).items.map(
        (row) => row.name,
      ),
    ).toEqual(["Siti Aminah"]);
    const ic = siti.profile!.icNumber;
    expect(
      (await listBranchApplicants({ q: `${ic.slice(0, 6)}-${ic.slice(6, 8)}-${ic.slice(8)}` }))
        .total,
    ).toBe(1);
    // Part of an IC number finds nothing, so the box can't be used to browse IC numbers
    expect((await listBranchApplicants({ q: ic.slice(0, 6) })).total).toBe(0);
  });

  it("pages on the server", async () => {
    const army = await createRecruiter("ARMY");
    const intakeId = await openIntake(army.id, "Big Drive");
    for (let index = 0; index < 22; index += 1) {
      const person = await createApplicant(`bulk-${index}`);
      await apply(person.id, intakeId);
    }
    signInAs(army.id);
    const second = await listBranchApplicants({ page: 2 });
    expect(second).toMatchObject({ total: 22, page: 2, pageCount: 2 });
    expect(second.items).toHaveLength(2);
  });

  it("offers the branch's intakes with applications and the years applied in", async () => {
    const { army } = await scenario();
    signInAs(army.id);
    const options = await getBranchApplicantFilterOptions();
    expect(options.intakes.map((intake) => intake.title).sort()).toEqual([
      "Army Enlistment Drive",
      "Army Officer Drive",
    ]);
    expect(options.years).toEqual([currentMalaysiaYear()]);
  });
});

describe("one applicant's page", () => {
  it("shows every application to this branch, newest first, and nothing from other branches", async () => {
    const { army, navy, ali, siti } = await scenario();
    signInAs(army.id);
    const person = await getBranchApplicant(ali.profile!.id);
    expect(person?.name).toBe("Ali bin Abu");
    expect(
      person?.applications.map((application) => [application.intakeTitle, application.status]),
    ).toEqual([
      ["Army Enlistment Drive", "IN_PROGRESS"],
      ["Army Officer Drive", "IN_PROGRESS"],
      ["Army Officer Drive", "WITHDRAWN"],
    ]);

    // The Navy recruiter sees only Ali's Navy application, and nothing of Siti, who never applied there
    signInAs(navy.id);
    expect(
      (await getBranchApplicant(ali.profile!.id))?.applications.map(
        (application) => application.intakeTitle,
      ),
    ).toEqual(["Navy Officer Drive"]);
    expect(await getBranchApplicant(siti.profile!.id)).toBeNull();
    expect(
      (await listBranchApplicants({})).items.map((row) => [row.name, row.applicationCount]),
    ).toEqual([["Ali bin Abu", 1]]);
  });

  it("refuses anyone who is not a recruiter", async () => {
    const { ali } = await scenario();
    signInAs(ali.id);
    await expect(listBranchApplicants({})).rejects.toThrow();
    await expect(getBranchApplicant(ali.profile!.id)).rejects.toThrow();
  });
});
