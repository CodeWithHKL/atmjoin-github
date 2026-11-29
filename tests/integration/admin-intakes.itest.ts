import { beforeEach, describe, expect, it } from "vitest";
import { createIntake, publishIntake } from "@/app/actions/intake";
import { getIntakeForAdmin } from "@/lib/queries/admin-intake";
import { listAllIntakes, listBranchIntakes } from "@/lib/queries/intakes";
import { getIntakeStageOverviewForAdmin } from "@/lib/queries/stages";
import {
  applyConfirmed,
  createApplicant,
  createRecruiter,
  createSuperAdmin,
  intakeInput,
  resetDatabase,
  signInAs,
  withdrawConfirmed,
} from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});

async function makeIntake(recruiterId: string, title: string, publish = true) {
  signInAs(recruiterId);
  const created = await createIntake(intakeInput({ title }), { acknowledgeOverlap: true });
  if (!created.ok) throw new Error(`create failed: ${created.error}`);
  if (publish) await publishIntake(created.intakeId);
  return created;
}

describe("the super admin's intakes", () => {
  it("lists every branch's intakes, drafts included, and narrows by branch or code", async () => {
    const army = await createRecruiter("ARMY");
    const navy = await createRecruiter("NAVY");
    await makeIntake(army.id, "Army Drive");
    await makeIntake(army.id, "Army Draft", false);
    const navyIntake = await makeIntake(navy.id, "Navy Drive");
    const admin = await createSuperAdmin();

    signInAs(admin.id);
    expect((await listAllIntakes({})).items.map((row) => row.title).sort()).toEqual([
      "Army Draft",
      "Army Drive",
      "Navy Drive",
    ]);
    expect((await listAllIntakes({ branch: "NAVY" })).items.map((row) => row.title)).toEqual(["Navy Drive"]);
    expect((await listAllIntakes({ status: "DRAFT" })).items.map((row) => row.title)).toEqual(["Army Draft"]);
    expect((await listAllIntakes({ q: navyIntake.code.toLowerCase() })).items.map((row) => row.title)).toEqual([
      "Navy Drive",
    ]);

    // A recruiter is still held to their own branch, even when the URL names another
    signInAs(army.id);
    expect((await listBranchIntakes({ branch: "NAVY" })).items.every((row) => row.branch === "ARMY")).toBe(true);
    await expect(listAllIntakes({})).rejects.toThrow();
  });

  it("shows one intake of any status read-only: creator, criteria, stages and application counts", async () => {
    const army = await createRecruiter("ARMY");
    const intake = await makeIntake(army.id, "Counted Drive");
    const draft = await makeIntake(army.id, "Quiet Draft", false);
    const first = await createApplicant("one");
    const second = await createApplicant("two");
    signInAs(first.id);
    const applied = await applyConfirmed(intake.intakeId);
    if (!applied.ok) throw new Error("apply failed");
    await withdrawConfirmed(applied.applicationId);
    signInAs(second.id);
    await applyConfirmed(intake.intakeId);

    const admin = await createSuperAdmin();
    signInAs(admin.id);
    const found = await getIntakeForAdmin(intake.intakeId);
    expect(found).toMatchObject({
      status: "PUBLISHED",
      createdBy: { id: army.id, fullName: "Recruiter army", email: army.email },
      detail: { title: "Counted Drive", branch: "ARMY" },
    });
    expect(found?.applications.total).toBe(2);
    expect(found?.applications.byStatus).toMatchObject({ IN_PROGRESS: 1, WITHDRAWN: 1 });
    expect(found?.detail.weights).toEqual({ academic: 30, aptitude: 25, physical: 20, interview: 25 });

    const stages = await getIntakeStageOverviewForAdmin(intake.intakeId);
    expect(stages?.map((stage) => stage.stage)).toEqual(["VERIFICATION", "APTITUDE", "MEDICAL", "PHYSICAL", "INTERVIEW"]);
    expect(stages?.[0]).toMatchObject({ state: "CURRENT", counts: { PENDING: 1 } });

    // Drafts are visible here, unlike on the public pages
    expect((await getIntakeForAdmin(draft.intakeId))?.status).toBe("DRAFT");
    expect(await getIntakeForAdmin("missing")).toBeNull();

    for (const outsider of [army.id, second.id, null]) {
      signInAs(outsider);
      await expect(getIntakeForAdmin(intake.intakeId)).rejects.toThrow();
      await expect(getIntakeStageOverviewForAdmin(intake.intakeId)).rejects.toThrow();
    }
  });
});
