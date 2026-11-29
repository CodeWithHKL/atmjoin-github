import { beforeEach, describe, expect, it } from "vitest";
import { deleteDocument, uploadDocument } from "@/app/actions/document";
import { createIntake, deleteDraftIntake, publishIntake, updateIntake } from "@/app/actions/intake";
import { saveProfileAnswers } from "@/app/actions/profile";
import { revealApplicationAnswer } from "@/app/actions/reveal";
import { prisma } from "@/lib/db";
import { listMyDocuments } from "@/lib/queries/documents";
import { getPublicIntakeDetail } from "@/lib/queries/intake-detail";
import {
  getApplicationSubmission,
  getApplyRequirements,
  getIntakeRequirements,
  getMyProfileAnswers,
} from "@/lib/queries/requirements";
import { fileExists } from "@/lib/storage";
import { applyConfirmed, createApplicant, createRecruiter, intakeInput, resetDatabase, signInAs, withdrawConfirmed } from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});

const PDF = new TextEncoder().encode("%PDF-1.4\n%fake pdf body for tests\n");
const nextOfKin = { name: "Siti Aminah", relationship: "PARENT", phone: "012-345 6789" };
const marital = { status: "SINGLE" };

async function uploadSpm(name = "spm.pdf") {
  const data = new FormData();
  data.set("kind", "SPM_CERTIFICATE");
  data.set("file", new File([PDF], name, { type: "application/pdf" }));
  const result = await uploadDocument(data);
  if (!result.ok) throw new Error(`upload failed: ${result.error}`);
  return result.documentId;
}

/** A published army intake that asks for next of kin (required), marital status (optional) and an SPM certificate (required). */
async function intakeWithRequirements() {
  const recruiter = await createRecruiter("ARMY");
  signInAs(recruiter.id);
  const created = await createIntake(intakeInput(), {
    requirements: [
      { item: "NEXT_OF_KIN", required: true },
      { item: "MARITAL_STATUS", required: false },
      { item: "DOC_SPM_CERTIFICATE", required: true },
    ],
  });
  if (!created.ok) throw new Error("create failed");
  await publishIntake(created.intakeId);
  const applicant = await createApplicant("req-applicant");
  signInAs(applicant.id);
  return { recruiter, applicant, intakeId: created.intakeId, code: created.code };
}

describe("setting an intake's requirements", () => {
  it("stores the list, audits the field name, and shows it on the public intake page", async () => {
    const { recruiter, intakeId, code } = await intakeWithRequirements();
    signInAs(recruiter.id);
    expect(await getIntakeRequirements(intakeId)).toEqual({
      locked: false,
      requirements: [
        { item: "DOC_SPM_CERTIFICATE", required: true },
        { item: "NEXT_OF_KIN", required: true },
        { item: "MARITAL_STATUS", required: false },
      ],
    });
    const audit = await prisma.auditLog.findFirstOrThrow({ where: { action: "intake.create" } });
    expect(audit.changedFields).toContain("requirements");

    // An update that leaves requirements out keeps the stored list.
    expect(await updateIntake(intakeId, intakeInput({ quota: 11 }))).toEqual({ ok: true });
    expect((await getIntakeRequirements(intakeId))?.requirements).toHaveLength(3);
    expect(await updateIntake(intakeId, intakeInput({ quota: 11 }), { requirements: [{ item: "DECLARATIONS", required: true }] })).toEqual({
      ok: true,
    });
    expect((await getIntakeRequirements(intakeId))?.requirements).toEqual([{ item: "DECLARATIONS", required: true }]);
    const update = await prisma.auditLog.findFirstOrThrow({ where: { action: "intake.update" }, orderBy: { at: "desc" } });
    expect(update.changedFields).toEqual(["requirements"]);
    expect((await getPublicIntakeDetail(code))?.requirements).toHaveLength(1);
  });

  it("refuses another branch, a repeated item and an unknown item", async () => {
    const { intakeId } = await intakeWithRequirements();
    const navy = await createRecruiter("NAVY");
    signInAs(navy.id);
    expect(await updateIntake(intakeId, intakeInput(), { requirements: [] })).toEqual({ ok: false, error: "forbidden" });
    expect(await getIntakeRequirements(intakeId)).toBeNull();

    const army = await prisma.user.findFirstOrThrow({ where: { branch: "ARMY" } });
    signInAs(army.id);
    const twice = [
      { item: "NEXT_OF_KIN", required: true },
      { item: "NEXT_OF_KIN", required: false },
    ];
    expect(await updateIntake(intakeId, intakeInput(), { requirements: twice })).toEqual({ ok: false, error: "invalid" });
    expect(await updateIntake(intakeId, intakeInput(), { requirements: [{ item: "BLOOD_TYPE", required: true }] })).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(await createIntake(intakeInput({ title: "Another" }), { requirements: twice })).toEqual({ ok: false, error: "invalid" });
  });

  it("freezes the list once anyone has applied, but an unchanged list is still accepted", async () => {
    const { recruiter, intakeId } = await intakeWithRequirements();
    await uploadSpm();
    expect(await applyConfirmed(intakeId, { NEXT_OF_KIN: nextOfKin })).toMatchObject({ ok: true });

    signInAs(recruiter.id);
    expect(await updateIntake(intakeId, intakeInput(), { requirements: [] })).toEqual({ ok: false, error: "requirements_locked" });
    const same = [
      { item: "MARITAL_STATUS", required: false },
      { item: "DOC_SPM_CERTIFICATE", required: true },
      { item: "NEXT_OF_KIN", required: true },
    ];
    expect(await updateIntake(intakeId, intakeInput(), { requirements: same })).toEqual({ ok: true });
    expect((await getIntakeRequirements(intakeId))?.locked).toBe(true);
  });

  it("lets a draft intake with requirements still be deleted", async () => {
    const recruiter = await createRecruiter("ARMY");
    signInAs(recruiter.id);
    const created = await createIntake(intakeInput(), { requirements: [{ item: "DECLARATIONS", required: true }] });
    if (!created.ok) throw new Error("create failed");
    expect(await deleteDraftIntake(created.intakeId)).toEqual({ ok: true });
    expect(await prisma.intakeRequirement.count()).toBe(0);
  });
});

describe("applying with requirements", () => {
  it("lists what is missing, by item name only", async () => {
    const { intakeId } = await intakeWithRequirements();
    expect(await applyConfirmed(intakeId)).toEqual({
      ok: false,
      error: "requirements_missing",
      items: ["DOC_SPM_CERTIFICATE", "NEXT_OF_KIN"],
    });
    expect(await applyConfirmed(intakeId, { MARITAL_STATUS: { status: "ENGAGED" } })).toEqual({
      ok: false,
      error: "answers_invalid",
      items: ["MARITAL_STATUS"],
    });
    expect(await applyConfirmed(intakeId, { DECLARATIONS: {} })).toEqual({ ok: false, error: "invalid" });
    expect(await prisma.application.count()).toBe(0);
  });

  it("stores a snapshot, links the document and writes the answers back to the profile", async () => {
    const { applicant, intakeId } = await intakeWithRequirements();
    const documentId = await uploadSpm();
    const applied = await applyConfirmed(intakeId, { NEXT_OF_KIN: nextOfKin, MARITAL_STATUS: marital });
    expect(applied).toMatchObject({ ok: true });
    if (!applied.ok) return;

    const answers = await prisma.applicationAnswer.findMany({ where: { applicationId: applied.applicationId }, orderBy: { item: "asc" } });
    expect(answers.map((answer) => [answer.item, answer.value])).toEqual([
      ["NEXT_OF_KIN", nextOfKin],
      ["MARITAL_STATUS", marital],
    ]);
    // The core documents go with every application; the catalogue document with its item
    expect(
      await prisma.applicationDocument.findMany({ where: { item: { not: null } }, select: { item: true, kind: true, documentId: true } }),
    ).toEqual([{ item: "DOC_SPM_CERTIFICATE", kind: "SPM_CERTIFICATE", documentId }]);
    expect(await prisma.applicationDocument.count({ where: { item: null } })).toBe(3);
    expect(await getMyProfileAnswers()).toEqual({ NEXT_OF_KIN: nextOfKin, MARITAL_STATUS: marital });

    // Names only in the audit log: the phone number and name never appear.
    const audit = await prisma.auditLog.findMany({ where: { actorId: applicant.id } });
    const create = audit.find((entry) => entry.action === "application.create");
    expect(create?.changedFields.sort()).toEqual(["DOC_SPM_CERTIFICATE", "MARITAL_STATUS", "NEXT_OF_KIN"]);
    expect(audit.find((entry) => entry.action === "profile.answers")?.changedFields.sort()).toEqual(["MARITAL_STATUS", "NEXT_OF_KIN"]);
    expect(JSON.stringify(audit)).not.toContain("012-345");
    expect(JSON.stringify(audit)).not.toContain("Siti");
  });

  it("pre-fills from the profile: answers saved earlier count without being sent again", async () => {
    const { intakeId } = await intakeWithRequirements();
    await uploadSpm();
    expect(await saveProfileAnswers({ NEXT_OF_KIN: nextOfKin })).toEqual({ ok: true });

    const form = await getApplyRequirements(intakeId);
    expect(form?.find((entry) => entry.item === "NEXT_OF_KIN")).toMatchObject({ kind: "info", prefill: nextOfKin });
    expect(form?.find((entry) => entry.item === "DOC_SPM_CERTIFICATE")).toMatchObject({ kind: "document", uploaded: { fileName: "spm.pdf" } });

    const applied = await applyConfirmed(intakeId);
    expect(applied).toMatchObject({ ok: true });
    // Nothing differed from the profile, so there is no write-back entry.
    expect(await prisma.auditLog.count({ where: { action: "profile.answers" } })).toBe(1);
  });

  it("never changes a submitted answer; withdrawing and applying again makes a new snapshot", async () => {
    const { intakeId } = await intakeWithRequirements();
    await uploadSpm();
    const first = await applyConfirmed(intakeId, { NEXT_OF_KIN: nextOfKin });
    if (!first.ok) throw new Error("apply failed");

    const answer = await prisma.applicationAnswer.findFirstOrThrow({ where: { applicationId: first.applicationId } });
    await expect(prisma.applicationAnswer.update({ where: { id: answer.id }, data: { value: marital } })).rejects.toThrow();
    await expect(prisma.applicationAnswer.delete({ where: { id: answer.id } })).rejects.toThrow();

    expect(await withdrawConfirmed(first.applicationId)).toEqual({ ok: true });
    const changed = { ...nextOfKin, name: "Ahmad Faiz", relationship: "SIBLING" };
    const second = await applyConfirmed(intakeId, { NEXT_OF_KIN: changed });
    if (!second.ok) throw new Error("reapply failed");

    const value = async (applicationId: string) =>
      (await prisma.applicationAnswer.findFirstOrThrow({ where: { applicationId, item: "NEXT_OF_KIN" } })).value;
    expect(await value(first.applicationId)).toEqual(nextOfKin);
    expect(await value(second.applicationId)).toEqual(changed);
  });

  it("works as before for an intake with no requirements", async () => {
    const recruiter = await createRecruiter("ARMY");
    signInAs(recruiter.id);
    const created = await createIntake(intakeInput());
    if (!created.ok) throw new Error("create failed");
    await publishIntake(created.intakeId);
    const applicant = await createApplicant("plain");
    signInAs(applicant.id);
    expect(await applyConfirmed(created.intakeId, { NEXT_OF_KIN: nextOfKin })).toEqual({ ok: false, error: "invalid" });
    expect(await applyConfirmed(created.intakeId)).toMatchObject({ ok: true });
  });
});

describe("documents a submitted application refers to", () => {
  it("are superseded, not deleted, when replaced or removed: the application keeps its file", async () => {
    const { recruiter, intakeId } = await intakeWithRequirements();
    const original = await uploadSpm("original.pdf");
    const applied = await applyConfirmed(intakeId, { NEXT_OF_KIN: nextOfKin });
    if (!applied.ok) throw new Error("apply failed");

    const replacement = await uploadSpm("newer.pdf");
    const kept = await prisma.document.findUniqueOrThrow({ where: { id: original } });
    expect(kept.supersededAt).not.toBeNull();
    expect(await fileExists(kept.storagePath)).toBe(true);
    expect(
      (await listMyDocuments()).documents.filter((document) => document.kind === "SPM_CERTIFICATE").map((document) => document.id),
    ).toEqual([replacement]);

    // The replacement is not linked to anything, so removing it deletes it outright.
    expect(await deleteDocument(replacement)).toMatchObject({ ok: true });
    expect(await prisma.document.count({ where: { id: replacement } })).toBe(0);
    // The superseded one is no longer in the library and can't be removed again.
    expect(await deleteDocument(original)).toEqual({ ok: false, error: "not_found" });

    signInAs(recruiter.id);
    const submission = await getApplicationSubmission(applied.applicationId);
    expect(submission?.find((entry) => entry.item === "DOC_SPM_CERTIFICATE")).toMatchObject({
      kind: "document",
      document: { id: original, fileName: "original.pdf" },
    });
  });

  it("supersedes a linked document on removal", async () => {
    const { intakeId } = await intakeWithRequirements();
    const documentId = await uploadSpm();
    expect(await applyConfirmed(intakeId, { NEXT_OF_KIN: nextOfKin })).toMatchObject({ ok: true });
    expect(await deleteDocument(documentId)).toMatchObject({ ok: true });
    expect((await prisma.document.findUniqueOrThrow({ where: { id: documentId } })).supersededAt).not.toBeNull();
    await expect(prisma.document.delete({ where: { id: documentId } })).rejects.toThrow();
  });
});

describe("the recruiter's view of a submission", () => {
  it("masks sensitive answers until an audited reveal, and stays inside the branch", async () => {
    const { recruiter, intakeId } = await intakeWithRequirements();
    await uploadSpm();
    const applied = await applyConfirmed(intakeId, { NEXT_OF_KIN: nextOfKin, MARITAL_STATUS: marital });
    if (!applied.ok) throw new Error("apply failed");

    signInAs(recruiter.id);
    const submission = await getApplicationSubmission(applied.applicationId);
    expect(submission?.find((entry) => entry.item === "NEXT_OF_KIN")).toEqual({
      item: "NEXT_OF_KIN",
      required: true,
      kind: "info",
      answered: true,
      sensitive: true,
    });
    expect(submission?.find((entry) => entry.item === "MARITAL_STATUS")).toMatchObject({ sensitive: false, value: marital });

    expect(await revealApplicationAnswer({ applicationId: applied.applicationId, item: "NEXT_OF_KIN", reason: "short" })).toEqual({
      ok: false,
      error: "invalid",
    });
    const revealed = await revealApplicationAnswer({
      applicationId: applied.applicationId,
      item: "NEXT_OF_KIN",
      reason: "Confirming emergency contact for the medical stage",
    });
    expect(revealed).toEqual({ ok: true, item: "NEXT_OF_KIN", value: nextOfKin });
    const audit = await prisma.auditLog.findFirstOrThrow({ where: { action: "reveal.answer" } });
    expect(audit).toMatchObject({ actorId: recruiter.id, entityId: applied.applicationId, changedFields: ["NEXT_OF_KIN"] });
    expect(JSON.stringify(audit)).not.toContain("012-345");

    const navy = await createRecruiter("NAVY");
    signInAs(navy.id);
    expect(await getApplicationSubmission(applied.applicationId)).toBeNull();
    expect(
      await revealApplicationAnswer({
        applicationId: applied.applicationId,
        item: "NEXT_OF_KIN",
        reason: "Trying to read another branch's data",
      }),
    ).toEqual({ ok: false, error: "not_found" });
  });
});

describe("saving profile answers", () => {
  it("validates each item, clears with null, and audits item names only", async () => {
    const applicant = await createApplicant("answers");
    signInAs(applicant.id);
    expect(await saveProfileAnswers({ NEXT_OF_KIN: { name: "X" }, DOC_TRANSCRIPT: "x" })).toEqual({
      ok: false,
      error: "invalid",
      items: ["DOC_TRANSCRIPT", "NEXT_OF_KIN"],
    });
    expect(await saveProfileAnswers({ MARITAL_STATUS: marital })).toEqual({ ok: true });
    expect(await saveProfileAnswers({ MARITAL_STATUS: marital })).toEqual({ ok: true });
    expect(await saveProfileAnswers({ MARITAL_STATUS: null })).toEqual({ ok: true });
    expect(await getMyProfileAnswers()).toEqual({});
    // Save, no-op, clear: two real changes.
    expect(await prisma.auditLog.count({ where: { action: "profile.answers" } })).toBe(2);
  });
});
