import { readFile } from "node:fs/promises";
import path from "node:path";
import { expect, it } from "vitest";
import { uploadDocument } from "@/app/actions/document";
import type { DocumentKind } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { signInAs } from "../tests/integration/helpers";

// Gives every applicant of the Verification-stage demo intake the three required documents, through the real
// upload action (content sniffing, size limit, audit and storage all run). Rerunning replaces the same kinds.
// DEMO_DOCS_DIR is the folder holding the three images; DEMO_SET=2 targets the spare set.
const DOCS_DIR = process.env.DEMO_DOCS_DIR ?? process.cwd();
const INTAKE_TITLE =
  process.env.DEMO_SET === "2" ? "Army Enlistment Drive Feb 2027" : "Army Enlistment Drive Dec 2026";

const FILES: { kind: DocumentKind; fileName: string }[] = [
  { kind: "IC_COPY", fileName: "IC Demo.jpg" },
  { kind: "PHOTO", fileName: "Passport Image Demo.jpg" },
  { kind: "ACADEMIC_CERTIFICATE", fileName: "SPM Certificate Demo.jpg" },
];

it("uploads the demo documents for the intake's applicants", async () => {
  const applications = await prisma.application.findMany({
    where: { intake: { title: INTAKE_TITLE }, status: { not: "WITHDRAWN" } },
    select: { applicant: { select: { userId: true } } },
  });
  expect(applications.length).toBeGreaterThan(0);

  const loaded = await Promise.all(
    FILES.map(async (entry) => ({ ...entry, bytes: await readFile(path.join(DOCS_DIR, entry.fileName)) })),
  );

  for (const application of applications) {
    signInAs(application.applicant.userId);
    for (const entry of loaded) {
      const form = new FormData();
      form.set("kind", entry.kind);
      form.set("file", new File([entry.bytes], entry.fileName, { type: "image/jpeg" }));
      expect(await uploadDocument(form)).toMatchObject({ ok: true });
    }
  }
  console.log(`Uploaded ${loaded.length} documents for ${applications.length} applicants of "${INTAKE_TITLE}".`);
});
