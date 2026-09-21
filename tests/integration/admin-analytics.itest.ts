import { beforeEach, describe, expect, it } from "vitest";
import { applyToIntake } from "@/app/actions/application";
import { createIntake, publishIntake } from "@/app/actions/intake";
import type { Branch } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { getAdminAnalytics } from "@/lib/queries/admin-analytics";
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

    const all = await getAdminAnalytics(undefined);
    expect(all.selected).toEqual(["ARMY", "NAVY", "AIR_FORCE"]);
    expect(all.slices.map((slice) => [slice.branch, slice.applications.total, slice.quota])).toEqual([
      ["ARMY", 2, 10],
      ["NAVY", 1, 5],
      ["AIR_FORCE", 3, 20],
    ]);

    const two = await getAdminAnalytics("ARMY,AIR_FORCE");
    expect(two.slices.map((slice) => slice.branch)).toEqual(["ARMY", "AIR_FORCE"]);
    expect(two.dailyMerged.at(-1)).toMatchObject({ ARMY: 2, AIR_FORCE: 3 });
    expect(two.dailyMerged.at(-1)).not.toHaveProperty("NAVY");

    const one = await getAdminAnalytics("NAVY");
    expect(one.slices).toHaveLength(1);
    expect(one.slices[0].funnel[0]).toMatchObject({ stage: "VERIFICATION", reached: 1 });
  });

  it("ignores junk in the filter and shows every branch", async () => {
    const admin = await createSuperAdmin();
    signInAs(admin.id);
    expect((await getAdminAnalytics("MOON")).selected).toEqual(["ARMY", "NAVY", "AIR_FORCE"]);
  });

  it("refuses recruiters and applicants, and holds counts only", async () => {
    await branchWithApplicants("ARMY", 1, 10);
    const admin = await createSuperAdmin();
    signInAs(admin.id);
    const json = JSON.stringify(await getAdminAnalytics(undefined));
    expect(json).not.toMatch(/icNumber|fullName|@test\.local|doctorNote|Applicant/);

    const recruiter = await prisma.user.findFirstOrThrow({ where: { role: "recruiter" } });
    signInAs(recruiter.id);
    await expect(getAdminAnalytics(undefined)).rejects.toThrow();
    const applicant = await createApplicant("outsider");
    signInAs(applicant.id);
    await expect(getAdminAnalytics(undefined)).rejects.toThrow();
  });
});
