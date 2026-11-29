import type { DocumentKind } from "@/generated/prisma/enums";
import { requireApplicant, requireRecruiter } from "@/lib/auth/authz";
import { prisma } from "@/lib/db";
import { missingDocumentKinds } from "@/lib/documents";

export interface DocumentInfo {
  id: string;
  kind: DocumentKind;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: Date;
}

const select = { id: true, kind: true, fileName: true, contentType: true, sizeBytes: true, uploadedAt: true } as const;

/** The applicant's own documents (their library). Never includes the storage path. */
export async function listMyDocuments(): Promise<{ documents: DocumentInfo[] }> {
  const applicant = await requireApplicant();
  if (!applicant.profileId) return { documents: [] };
  const documents = await prisma.document.findMany({
    where: { profileId: applicant.profileId, supersededAt: null },
    orderBy: [{ uploadedAt: "desc" }, { id: "asc" }],
    select,
  });
  return { documents };
}

/**
 * The files sent with one application, for a recruiter of the intake's branch: the core documents
 * and "other" uploads it was submitted with. Catalogue documents are shown with the submission.
 */
export async function listApplicationDocuments(
  applicationId: string,
): Promise<{ documents: DocumentInfo[]; missing: DocumentKind[] } | null> {
  const recruiter = await requireRecruiter();
  const application = await prisma.application.findFirst({
    where: { id: applicationId, intake: { branch: recruiter.branch } },
    select: {
      intake: { select: { track: true } },
      documents: {
        where: { item: null },
        orderBy: [{ kind: "asc" }],
        select: { document: { select } },
      },
    },
  });
  if (!application) return null;
  const documents = application.documents.map((entry) => entry.document);
  // Applying requires the core documents, but applications from before 2026-11-30 may lack some
  return { documents, missing: missingDocumentKinds(application.intake.track, documents.map((document) => document.kind)) };
}
