import { beforeEach, describe, expect, it } from "vitest";
import { GET } from "@/app/api/documents/[id]/route";
import { deleteDocument, uploadDocument } from "@/app/actions/document";
import { createIntake, publishIntake, updateIntake } from "@/app/actions/intake";
import { enterStageResult, finalizeStage } from "@/app/actions/stage";
import { addDays, malaysiaToday } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { MAX_DOCUMENTS_PER_APPLICANT, MAX_DOCUMENT_BYTES } from "@/lib/documents";
import { getApplicantForAdmin } from "@/lib/queries/branch-applicants";
import { listApplicationDocuments, listMyDocuments } from "@/lib/queries/documents";
import { listStageWorklist } from "@/lib/queries/stages";
import { fileExists } from "@/lib/storage";
import { applyConfirmed, createApplicant, createRecruiter, createSuperAdmin, intakeInput, resetDatabase, signInAs } from "./helpers";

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
  const applicant = await createApplicant("doc-applicant", { documents: false });
  signInAs(applicant.id);
  // Applying needs the core documents, sent as they are now
  const core: Record<string, string> = {};
  for (const [kind, file] of [
    ["IC_COPY", png("ic-at-apply.png")],
    ["ACADEMIC_CERTIFICATE", pdf("degree-at-apply.pdf")],
    ["PHOTO", png("photo-at-apply.png")],
  ] as const) {
    const uploaded = await upload(kind, file);
    if (!uploaded.ok) throw new Error("core upload failed");
    core[kind] = uploaded.documentId;
  }
  const applied = await applyConfirmed(created.intakeId);
  if (!applied.ok) throw new Error("apply failed");
  return { recruiter, applicant, intakeId: created.intakeId, applicationId: applied.applicationId, core };
}

describe("uploading", () => {
  it("stores a valid file on disk with its sniffed type, and audits names only", async () => {
    const applicant = await createApplicant("a1", { documents: false });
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
    const applicant = await createApplicant("a1", { documents: false });
    signInAs(applicant.id);
    const html = new File(["<html><script>alert(1)</script></html>"], "cert.pdf", { type: "application/pdf" });
    expect(await upload("ACADEMIC_CERTIFICATE", html)).toEqual({ ok: false, error: "unsupported_type" });
    const exe = new File([Uint8Array.from([0x4d, 0x5a, 0x90, 0x00])], "photo.png", { type: "image/png" });
    expect(await upload("PHOTO", exe)).toEqual({ ok: false, error: "unsupported_type" });
    expect(await upload("PHOTO", new File([], "empty.png", { type: "image/png" }))).toEqual({ ok: false, error: "empty" });
    expect(await prisma.document.count()).toBe(0);
  });

  it("rejects oversized files, missing fields and unknown kinds", async () => {
    const applicant = await createApplicant("a1", { documents: false });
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
    const applicant = await createApplicant("a1", { documents: false });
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
    const applicant = await createApplicant("a1", { documents: false });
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
    const applicant = await createApplicant("a1", { documents: false });
    signInAs(applicant.id);
    await Promise.all([upload("PHOTO", png("one.png")), upload("PHOTO", png("two.png")), upload("PHOTO", png("three.png"))]);
    expect(await prisma.document.count({ where: { kind: "PHOTO" } })).toBe(1);
  });
});

describe("deleting", () => {
  it("deletes only the owner's document, from the database and the disk", async () => {
    const owner = await createApplicant("owner", { documents: false });
    const other = await createApplicant("other", { documents: false });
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

  it("lets the applicant replace and remove files after applying, while the application keeps what was sent", async () => {
    const { recruiter, applicant, intakeId, applicationId, core } = await applicantWhoApplied();

    // Even after Verification is finalized, the library stays the applicant's to change
    signInAs(recruiter.id);
    await updateIntake(intakeId, intakeInput({ closesAt: `${addDays(malaysiaToday(), -1)}T23:59` }));
    await enterStageResult({ applicationId, stage: "VERIFICATION", outcome: "PASSED" });
    expect(await finalizeStage({ intakeId, stage: "VERIFICATION" })).toMatchObject({ ok: true });

    signInAs(applicant.id);
    expect(await upload("IC_COPY", png("newer.png"))).toMatchObject({ ok: true });
    expect(await deleteDocument(core.PHOTO)).toMatchObject({ ok: true });
    expect((await listMyDocuments()).documents.map((document) => document.fileName).sort()).toEqual([
      "degree-at-apply.pdf",
      "newer.png",
    ]);
    // The sent files are superseded, not deleted, so the record of what was sent survives
    expect(await prisma.document.count({ where: { id: { in: [core.IC_COPY, core.PHOTO] }, supersededAt: { not: null } } })).toBe(2);

    signInAs(recruiter.id);
    const sent = await listApplicationDocuments(applicationId);
    expect(sent?.documents.map((document) => document.fileName).sort()).toEqual([
      "degree-at-apply.pdf",
      "ic-at-apply.png",
      "photo-at-apply.png",
    ]);
    expect(sent?.missing).toEqual([]);
    expect((await download(core.IC_COPY)).status).toBe(200);
  });
});

describe("downloading", () => {
  it("streams to the owner with safe headers, inline for images and as a download for PDFs", async () => {
    const applicant = await createApplicant("a1", { documents: false });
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

  it("lets a recruiter of the branch open the files sent with an application, and records that they did", async () => {
    const { recruiter, applicant, applicationId, core } = await applicantWhoApplied();
    // Uploaded after applying: not part of the application
    signInAs(applicant.id);
    const later = await upload("OTHER", png("later.png"));
    if (!later.ok) throw new Error("setup failed");

    signInAs(recruiter.id);
    expect((await download(core.IC_COPY)).status).toBe(200);
    expect((await download(later.documentId)).status).toBe(404);
    const views = await prisma.auditLog.findMany({ where: { action: "document.view" } });
    expect(views).toHaveLength(1);
    expect(views[0]).toMatchObject({ actorId: recruiter.id, entityId: core.IC_COPY });
    expect(JSON.stringify(views)).not.toContain("ic-at-apply");

    const listed = await listApplicationDocuments(applicationId);
    expect(listed?.missing).toEqual([]);
    expect(listed?.documents).toHaveLength(3);
    expect(JSON.stringify(listed)).not.toContain(applicant.id);
  });

  it("lets a super admin open the files sent with an application in any branch, and records that they did", async () => {
    const { applicant, applicationId, core } = await applicantWhoApplied();
    signInAs(applicant.id);
    const later = await upload("OTHER", png("later.png"));
    if (!later.ok) throw new Error("setup failed");
    const { applicantId } = await prisma.application.findUniqueOrThrow({ where: { id: applicationId } });

    const admin = await createSuperAdmin();
    signInAs(admin.id);
    const person = await getApplicantForAdmin(applicantId);
    const listed = person?.applications[0].documents ?? [];
    expect(listed.map((document) => document.id).sort()).toEqual(Object.values(core).sort());
    expect(JSON.stringify(listed)).not.toContain("storagePath");

    expect((await download(core.PHOTO)).status).toBe(200);
    // Not sent with any application: not part of recruitment, so not the admin's to open
    expect((await download(later.documentId)).status).toBe(404);
    const views = await prisma.auditLog.findMany({ where: { action: "document.view" } });
    expect(views).toHaveLength(1);
    expect(views[0]).toMatchObject({ actorId: admin.id, actorRole: "super_admin", entityId: core.PHOTO });
  });

  it("answers 401 to anonymous callers and an identical 404 to everyone not entitled", async () => {
    const { applicant } = await applicantWhoApplied();
    const uploaded = await upload("IC_COPY", png());
    if (!uploaded.ok) throw new Error("setup failed");

    signInAs(null);
    expect((await download(uploaded.documentId)).status).toBe(401);

    const outsiders = [
      (await createApplicant("nosy", { documents: false })).id,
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
    const applicant = await createApplicant("a1", { documents: false });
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
    await upload("OTHER", png());
    const mine = await listMyDocuments();
    // The three core documents sent when applying, and the one added afterwards
    expect(mine.documents).toHaveLength(4);
    expect(Object.keys(mine.documents[0]).sort()).toEqual(["contentType", "fileName", "id", "kind", "sizeBytes", "uploadedAt"]);

    signInAs(recruiter.id);
    const worklist = await listStageWorklist(intakeId, "VERIFICATION", {});
    expect(worklist?.items[0].missingDocuments).toEqual([]);

    const navy = await createRecruiter("NAVY");
    signInAs(navy.id);
    expect(await listApplicationDocuments(applicationId)).toBeNull();
  });
});
