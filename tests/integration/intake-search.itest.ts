import { beforeEach, describe, expect, it } from "vitest";
import { createIntake, publishIntake } from "@/app/actions/intake";
import { prisma } from "@/lib/db";
import { listIntakeApplicants } from "@/lib/queries/applications";
import { listStageWorklist } from "@/lib/queries/stages";
import { applyConfirmed, createApplicant, createRecruiter, intakeInput, resetDatabase, signInAs } from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});

describe("search inside one intake", () => {
  it("finds applicants by name or code, never by IC number, and stays inside the branch", async () => {
    const recruiter = await createRecruiter("ARMY");
    signInAs(recruiter.id);
    const created = await createIntake(intakeInput({ title: "Search drive" }), { acknowledgeOverlap: true });
    if (!created.ok) throw new Error("create failed");
    await publishIntake(created.intakeId);

    const codes: string[] = [];
    for (const tag of ["aina", "hafiz", "charlie"]) {
      const user = await createApplicant(tag);
      signInAs(user.id);
      const applied = await applyConfirmed(created.intakeId);
      if (!applied.ok) throw new Error("apply failed");
      const application = await prisma.application.findUniqueOrThrow({ where: { id: applied.applicationId } });
      codes.push(application.code);
    }
    const ic = (await prisma.application.findFirstOrThrow({ where: { code: codes[1] } })).icNumberAtApply;

    signInAs(recruiter.id);
    const names = async (q: string) =>
      (await listIntakeApplicants(created.intakeId, { q }))?.items.map((row) => row.applicantName).sort();
    expect(await names("hafiz")).toEqual(["Applicant hafiz"]);
    expect(await names(codes[0].toLowerCase())).toEqual(["Applicant aina"]);
    expect(await names(ic ?? "000")).toEqual([]);
    expect((await names(""))?.length).toBe(3);

    const worklist = await listStageWorklist(created.intakeId, "VERIFICATION", { q: "aina" });
    expect(worklist?.items.map((row) => row.applicantName)).toEqual(["Applicant aina"]);
    expect(worklist?.total).toBe(1);

    // Another branch's recruiter gets nothing, whatever they search
    const navy = await createRecruiter("NAVY");
    signInAs(navy.id);
    expect(await listIntakeApplicants(created.intakeId, { q: "hafiz" })).toBeNull();
    expect(await listStageWorklist(created.intakeId, "VERIFICATION", { q: "hafiz" })).toBeNull();
  });
});
