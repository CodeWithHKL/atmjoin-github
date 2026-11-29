import { beforeEach, describe, expect, it } from "vitest";
import { GET } from "@/app/api/documents/[id]/route";
import { applyToIntake } from "@/app/actions/application";
import { deleteDocument, uploadDocument } from "@/app/actions/document";
import { createIntake, publishIntake, updateIntake } from "@/app/actions/intake";
import { enterStageResult, finalizeStage } from "@/app/actions/stage";
import { addDays, malaysiaToday } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { MAX_DOCUMENTS_PER_APPLICANT, MAX_DOCUMENT_BYTES } from "@/lib/documents";
import { listApplicationDocuments, listMyDocuments } from "@/lib/queries/documents";
import { listStageWorklist } from "@/lib/queries/stages";
import { fileExists } from "@/lib/storage";
import { createApplicant, createRecruiter, createSuperAdmin, intakeInput, resetDatabase, signInAs } from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4, 5]);
const PDF = new TextEncoder().encode("%PDF-1.4\n%fake pdf body for tests\n");

function form(kind: string | null, file: File | null): FormData {
  const data = new FormData();
  if (kind !== null) data.set("kind", kind);
  if (file) data.set("file", file);
  return data;
}

const png = (name = "ic.png") => new File([PNG], name, { type: "image/png" });
const pdf = (name = "cert.pdf") => new File([PDF], name, { type: "application/pdf" });

async function upload(kind: string, file: File) {
  return uploadDocument(form(kind, file));
}

async function download(documentId: string) {
  return GET(new Request(`http://localhost/api/documents/${documentId}`), { params: Promise.resolve({ id: documentId }) });
}

/** One published intake of the army with one applicant who has applied. */
async function applicantWhoApplied() {
  const recruiter = await createRecruiter("ARMY");
  signInAs(recruiter.id);
  const created = await createIntake(intakeInput());
  if (!created.ok) throw new Error("create failed");
  await publishIntake(created.intakeId);
  const applicant = await createApplicant("doc-applicant");
  signInAs(applicant.id);
  const applied = await applyToIntake(created.intakeId);
  if (!applied.ok) throw new Error("apply failed");
  return { recruiter, applicant, intakeId: created.intakeId, applicationId: applied.applicationId };
}

describe("uploading", () => {
  it("stores a valid file on disk with its sniffed type, and audits names only", async () => {
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    const result = await upload("IC_COPY", png("..\\..\\secret folder\\My IC.png"));
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;

    const row = await prisma.document.findUniqueOrThrow({ where: { id: result.documentId } });
    expect(row).toMatchObject({ kind: "IC_COPY", fileName: "My IC.png", contentType: "image/png", sizeBytes: PNG.length });
    expect(row.storagePath).toMatch(/^[a-f0-9]{32}$/);
    expect(await fileExists(row.storagePath)).toBe(true);

    const audit = await prisma.auditLog.findFirstOrThrow({ where: { action: "document.upload" } });
    expect(audit.changedFields).toEqual(["kind", "fileName", "contentType", "sizeBytes"]);
    expect(JSON.stringify(audit)).not.toMatch(/My IC|\.png/);
  });

  it("trusts the bytes, not the name or the declared type", async () => {
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    const html = new File(["<html><script>alert(1)</script></html>"], "cert.pdf", { type: "application/pdf" });
    expect(await upload("ACADEMIC_CERTIFICATE", html)).toEqual({ ok: false, error: "unsupported_type" });
    const exe = new File([Uint8Array.from([0x4d, 0x5a, 0x90, 0x00])], "photo.png", { type: "image/png" });
    expect(await upload("PHOTO", exe)).toEqual({ ok: false, error: "unsupported_type" });
    expect(await upload("PHOTO", new File([], "empty.png", { type: "image/png" }))).toEqual({ ok: false, error: "empty" });
    expect(await prisma.document.count()).toBe(0);
  });

  it("rejects oversized files, missing fields and unknown kinds", async () => {
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    const big = new Uint8Array(MAX_DOCUMENT_BYTES + 1);
    big.set(PNG);
    expect(await upload("PHOTO", new File([big], "big.png", { type: "image/png" }))).toEqual({ ok: false, error: "too_large" });
    expect(await uploadDocument(form("PHOTO", null))).toEqual({ ok: false, error: "invalid" });
    expect(await uploadDocument(form(null, png()))).toEqual({ ok: false, error: "invalid" });
    expect(await uploadDocument(form("PASSPORT", png()))).toEqual({ ok: false, error: "invalid" });
    expect(await prisma.document.count()).toBe(0);
  });

  it("replaces a required kind, removing the old row and file, but lets OTHER repeat", async () => {
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    const first = await upload("IC_COPY", png("first.png"));
    const firstPath = first.ok ? (await prisma.document.findUniqueOrThrow({ where: { id: first.documentId } })).storagePath : "";
    const second = await upload("IC_COPY", pdf("second.pdf"));
    if (!first.ok || !second.ok) throw new Error("setup failed");
    expect(await prisma.document.findUnique({ where: { id: first.documentId } })).toBeNull();
    expect(await prisma.document.count({ where: { kind: "IC_COPY" } })).toBe(1);
    expect(await fileExists(firstPath)).toBe(false);
    expect(await prisma.auditLog.count({ where: { action: "document.replace" } })).toBe(1);

    await upload("OTHER", png("a.png"));
    await upload("OTHER", png("b.png"));
    expect(await prisma.document.count({ where: { kind: "OTHER" } })).toBe(2);
    // The replaced file is gone from disk; only the two OTHER files and the new IC file remain.
    const rows = await prisma.document.findMany();
    for (const row of rows) expect(await fileExists(row.storagePath)).toBe(true);
  });

  it("caps the number of files per applicant", async () => {
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    for (let index = 0; index < MAX_DOCUMENTS_PER_APPLICANT; index += 1) {
      expect(await upload("OTHER", png(`f${index}.png`))).toMatchObject({ ok: true });
    }
    expect(await upload("OTHER", png("one-too-many.png"))).toEqual({ ok: false, error: "too_many" });
  });

  it("is limited to applicants with a profile", async () => {
    const recruiter = await createRecruiter("ARMY");
    signInAs(recruiter.id);
    expect(await upload("PHOTO", png())).toEqual({ ok: false, error: "forbidden" });
    signInAs(null);
    expect(await upload("PHOTO", png())).toEqual({ ok: false, error: "forbidden" });
    const bare = await prisma.user.create({ data: { email: "bare@test.local", passwordHash: "x", role: "applicant" } });
    signInAs(bare.id);
    expect(await upload("PHOTO", png())).toEqual({ ok: false, error: "profile_required" });
  });

  it("serialises simultaneous uploads of the same kind into one document", async () => {
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    await Promise.all([upload("PHOTO", png("one.png")), upload("PHOTO", png("two.png")), upload("PHOTO", png("three.png"))]);
    expect(await prisma.document.count({ where: { kind: "PHOTO" } })).toBe(1);
  });
});

describe("deleting and the verification lock", () => {
  it("deletes only the owner's document, from the database and the disk", async () => {
    const owner = await createApplicant("owner");
    const other = await createApplicant("other");
    signInAs(owner.id);
    const uploaded = await upload("PHOTO", png());
    if (!uploaded.ok) throw new Error("setup failed");
    const row = await prisma.document.findUniqueOrThrow({ where: { id: uploaded.documentId } });

    signInAs(other.id);
    expect(await deleteDocument(uploaded.documentId)).toEqual({ ok: false, error: "not_found" });
    signInAs(owner.id);
    expect(await deleteDocument(uploaded.documentId)).toEqual({ ok: true, documentId: uploaded.documentId });
    expect(await prisma.document.count()).toBe(0);
    expect(await fileExists(row.storagePath)).toBe(false);
    expect(await deleteDocument(uploaded.documentId)).toEqual({ ok: false, error: "not_found" });
  });

  it("locks replacing and deleting once a live application has passed Verification, but still allows new documents", async () => {
    const { recruiter, applicant, intakeId, applicationId } = await applicantWhoApplied();
    const ic = await upload("IC_COPY", png());
    if (!ic.ok) throw new Error("setup failed");

    // Before Verification is finalized the applicant can still change their mind.
    expect(await upload("IC_COPY", png("newer.png"))).toMatchObject({ ok: true });
    const current = await prisma.document.findFirstOrThrow({ where: { kind: "IC_COPY" } });

    signInAs(recruiter.id);
    await updateIntake(intakeId, intakeInput({ closesAt: `${addDays(malaysiaToday(), -1)}T23:59` }));
    await enterStageResult({ applicationId, stage: "VERIFICATION", outcome: "PASSED" });
    expect(await finalizeStage({ intakeId, stage: "VERIFICATION" })).toMatchObject({ ok: true });

    signInAs(applicant.id);
    expect((await listMyDocuments()).locked).toBe(true);
    expect(await upload("IC_COPY", png("tampered.png"))).toEqual({ ok: false, error: "locked" });
    expect(await deleteDocument(current.id)).toEqual({ ok: false, error: "locked" });
    expect(await upload("PHOTO", png("photo.png"))).toMatchObject({ ok: true });
    expect(await upload("OTHER", png("extra.png"))).toMatchObject({ ok: true });
    expect(await prisma.document.findUniqueOrThrow({ where: { id: current.id } })).toMatchObject({ fileName: "newer.png" });

    // Catalogue documents are outside the lock: each application keeps its own copy.
    const spm = await upload("SPM_CERTIFICATE", pdf("spm.pdf"));
    if (!spm.ok) throw new Error("catalogue upload failed");
    expect(await upload("SPM_CERTIFICATE", pdf("spm-newer.pdf"))).toMatchObject({ ok: true });
    const latest = await prisma.document.findFirstOrThrow({ where: { kind: "SPM_CERTIFICATE" } });
    expect(await deleteDocument(latest.id)).toMatchObject({ ok: true });
  });
});

describe("downloading", () => {
  it("streams to the owner with safe headers, inline for images and as a download for PDFs", async () => {
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    const image = await upload("PHOTO", png("me.png"));
    const certificate = await upload("ACADEMIC_CERTIFICATE", pdf("degree.pdf"));
    if (!image.ok || !certificate.ok) throw new Error("setup failed");

    const imageResponse = await download(image.documentId);
    expect(imageResponse.status).toBe(200);
    expect(Array.from(new Uint8Array(await imageResponse.arrayBuffer()))).toEqual(Array.from(PNG));
    expect(imageResponse.headers.get("Content-Type")).toBe("image/png");
    expect(imageResponse.headers.get("Content-Disposition")).toMatch(/^inline;/);
    expect(imageResponse.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(imageResponse.headers.get("Cache-Control")).toBe("private, no-store");
    expect(imageResponse.headers.get("Content-Security-Policy")).toContain("sandbox");

    const pdfResponse = await download(certificate.documentId);
    expect(pdfResponse.headers.get("Content-Disposition")).toMatch(/^attachment;/);
    expect(await prisma.auditLog.count({ where: { action: "document.view" } })).toBe(0);
  });

  it("lets a recruiter of the applicant's branch open it, and records that they did", async () => {
    const { recruiter, applicant, applicationId } = await applicantWhoApplied();
    const uploaded = await upload("IC_COPY", png("private-name.png"));
    if (!uploaded.ok) throw new Error("setup failed");

    signInAs(recruiter.id);
    expect((await download(uploaded.documentId)).status).toBe(200);
    const views = await prisma.auditLog.findMany({ where: { action: "document.view" } });
    expect(views).toHaveLength(1);
    expect(views[0]).toMatchObject({ actorId: recruiter.id, entityId: uploaded.documentId });
    expect(JSON.stringify(views)).not.toContain("private-name");

    const listed = await listApplicationDocuments(applicationId);
    expect(listed?.missing).toEqual(["ACADEMIC_CERTIFICATE", "PHOTO"]);
    expect(JSON.stringify(listed)).not.toContain(applicant.id);
  });

  it("answers 401 to anonymous callers and an identical 404 to everyone not entitled", async () => {
    const { applicant } = await applicantWhoApplied();
    const uploaded = await upload("IC_COPY", png());
    if (!uploaded.ok) throw new Error("setup failed");

    signInAs(null);
    expect((await download(uploaded.documentId)).status).toBe(401);

    const outsiders = [
      (await createApplicant("nosy")).id,
      (await createRecruiter("NAVY")).id,
      (await createSuperAdmin()).id,
    ];
    for (const outsider of outsiders) {
      signInAs(outsider);
      const response = await download(uploaded.documentId);
      expect(response.status).toBe(404);
      expect(await response.text()).toBe("Not found");
    }

    // The same recruiter branch is not enough on its own: the applicant must have applied there.
    const strangerBranchMate = await createRecruiter("NAVY", "navy-two");
    signInAs(strangerBranchMate.id);
    expect((await download(uploaded.documentId)).status).toBe(404);

    signInAs(applicant.id);
    expect((await download("does-not-exist")).status).toBe(404);
    expect(await prisma.auditLog.count({ where: { action: "document.view" } })).toBe(0);
  });

  it("answers 404 when the file has vanished from disk, and stops at once for a deactivated account", async () => {
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    const uploaded = await upload("PHOTO", png());
    if (!uploaded.ok) throw new Error("setup failed");
    const row = await prisma.document.findUniqueOrThrow({ where: { id: uploaded.documentId } });

    await prisma.user.update({ where: { id: applicant.id }, data: { active: false } });
    expect((await download(uploaded.documentId)).status).toBe(401);
    await prisma.user.update({ where: { id: applicant.id }, data: { active: true } });

    await prisma.document.update({ where: { id: row.id }, data: { storagePath: "0".repeat(32) } });
    expect((await download(uploaded.documentId)).status).toBe(404);
  });
});

describe("what recruiters and applicants can list", () => {
  it("shows the applicant their own documents without storage paths, and recruiters of other branches nothing", async () => {
    const { recruiter, applicationId, intakeId } = await applicantWhoApplied();
    await upload("PHOTO", png());
    const mine = await listMyDocuments();
    expect(mine.documents).toHaveLength(1);
    expect(Object.keys(mine.documents[0]).sort()).toEqual(["contentType", "fileName", "id", "kind", "sizeBytes", "uploadedAt"]);

    signInAs(recruiter.id);
    const worklist = await listStageWorklist(intakeId, "VERIFICATION", {});
    expect(worklist?.items[0].missingDocuments).toEqual(["IC_COPY", "ACADEMIC_CERTIFICATE"]);

    const navy = await createRecruiter("NAVY");
    signInAs(navy.id);
    expect(await listApplicationDocuments(applicationId)).toBeNull();
  });
});
