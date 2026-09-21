import { beforeEach, describe, expect, it } from "vitest";
import { createIntake, publishIntake } from "@/app/actions/intake";
import type { Stage } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { listBranchIntakes } from "@/lib/queries/intakes";
import { createRecruiter, intakeInput, resetDatabase, signInAs } from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});

async function intakeWith(title: string, finalized: Stage[], publish = true) {
  const created = await createIntake(intakeInput({ title }), { acknowledgeOverlap: true });
  if (!created.ok) throw new Error(`create failed: ${created.error}`);
  if (publish) await publishIntake(created.intakeId);
  if (finalized.length > 0) {
    await prisma.intakeStage.updateMany({
      where: { intakeId: created.intakeId, stage: { in: finalized } },
      data: { finalizedAt: new Date() },
    });
  }
  return created.intakeId;
}

const titles = async (stage?: string) =>
  (await listBranchIntakes({ stage })).items.map((row) => row.title).sort();

describe("stage filter on the recruiter intake list", () => {
  it("lists each intake under the first stage that is not finalized", async () => {
    const recruiter = await createRecruiter("ARMY");
    signInAs(recruiter.id);
    await intakeWith("At verification", []);
    await intakeWith("At aptitude", ["VERIFICATION"]);
    await intakeWith("At physical", ["VERIFICATION", "APTITUDE", "MEDICAL"]);
    await intakeWith("Finished", ["VERIFICATION", "APTITUDE", "MEDICAL", "PHYSICAL", "INTERVIEW"]);
    await intakeWith("Still a draft", [], false);

    expect(await titles("VERIFICATION")).toEqual(["At verification"]);
    expect(await titles("APTITUDE")).toEqual(["At aptitude"]);
    expect(await titles("MEDICAL")).toEqual([]);
    expect(await titles("PHYSICAL")).toEqual(["At physical"]);
    expect(await titles("INTERVIEW")).toEqual([]);
    expect(await titles("FINISHED")).toEqual(["Finished"]);
    // No stage filter: everything, drafts included
    expect(await titles()).toHaveLength(5);
  });

  it("reports the current stage on each row, and none for a draft", async () => {
    const recruiter = await createRecruiter("ARMY");
    signInAs(recruiter.id);
    await intakeWith("At aptitude", ["VERIFICATION"]);
    await intakeWith("Still a draft", [], false);

    const rows = (await listBranchIntakes({})).items;
    expect(rows.find((row) => row.title === "At aptitude")?.currentStage).toBe("APTITUDE");
    expect(rows.find((row) => row.title === "Still a draft")?.currentStage).toBeNull();
  });

  it("combines with the status filter and stays inside the recruiter's branch", async () => {
    const army = await createRecruiter("ARMY");
    signInAs(army.id);
    await intakeWith("Army running", []);
    const navy = await createRecruiter("NAVY");
    signInAs(navy.id);
    await intakeWith("Navy running", []);

    signInAs(army.id);
    expect(await titles("VERIFICATION")).toEqual(["Army running"]);
    expect((await listBranchIntakes({ stage: "VERIFICATION", status: "DRAFT" })).items).toEqual([]);
  });

  it("ignores an unknown stage value", async () => {
    const recruiter = await createRecruiter("ARMY");
    signInAs(recruiter.id);
    await intakeWith("Anything", []);
    expect(await titles("NONSENSE")).toEqual(["Anything"]);
  });
});
