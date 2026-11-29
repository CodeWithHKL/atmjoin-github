import type { DocumentKind } from "@/generated/prisma/enums";
import { requireApplicant, requireRecruiter } from "@/lib/auth/authz";
import { prisma } from "@/lib/db";
import { documentsLocked, missingDocumentKinds } from "@/lib/documents";

export interface DocumentInfo {
  id: string;
  kind: DocumentKind;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: Date;
}

const select = { id: true, kind: true, fileName: true, contentType: true, sizeBytes: true, uploadedAt: true } as const;

/** The applicant's own documents. Never includes the storage path. */
export async function listMyDocuments(): Promise<{ documents: DocumentInfo[]; locked: boolean }> {
  const applicant = await requireApplicant();
  if (!applicant.profileId) return { documents: [], locked: false };

  const [documents, applications] = await Promise.all([
    prisma.document.findMany({ where: { profileId: applicant.profileId, supersededAt: null }, orderBy: [{ uploadedAt: "desc" }, { id: "asc" }], select }),
    prisma.application.findMany({
      where: { applicantId: applicant.profileId },
      select: { status: true, intake: { select: { stages: { where: { stage: "VERIFICATION" }, select: { finalizedAt: true } } } } },
    }),
  ]);
  const locked = documentsLocked(
    applications.map((application) => ({
      status: application.status,
      verificationFinalized: application.intake.stages.some((stage) => stage.finalizedAt !== null),
    })),
  );
  return { documents, locked };
}

/** Documents of one application's applicant, only for a recruiter of the intake's branch. */
export async function listApplicationDocuments(
  applicationId: string,
): Promise<{ documents: DocumentInfo[]; missing: DocumentKind[] } | null> {
  const recruiter = await requireRecruiter();
  const application = await prisma.application.findFirst({
    where: { id: applicationId, intake: { branch: recruiter.branch } },
    select: { applicantId: true, intake: { select: { track: true } } },
  });
  if (!application) return null;

  const documents = await prisma.document.findMany({
    where: { profileId: application.applicantId, supersededAt: null },
    orderBy: [{ kind: "asc" }, { uploadedAt: "desc" }],
    select,
  });
  return { documents, missing: missingDocumentKinds(application.intake.track, documents.map((document) => document.kind)) };
}
