import type { ApplicationStatus, Stage } from "@/generated/prisma/enums";
import { requireRecruiter } from "@/lib/auth/authz";
import { prisma } from "@/lib/db";

export interface ApplicantSummary {
  applicationId: string;
  code: string;
  /** Name only: IC number, phone, address and medical data are not part of this summary. */
  applicantName: string;
  status: ApplicationStatus;
  currentStage: Stage;
}

/** One application of the given intake, only if the intake belongs to the recruiter's branch. */
export async function getApplicantSummary(
  intakeId: string,
  applicationId: string,
): Promise<ApplicantSummary | null> {
  const recruiter = await requireRecruiter();
  const row = await prisma.application.findFirst({
    where: { id: applicationId, intakeId, intake: { branch: recruiter.branch } },
    select: {
      id: true,
      code: true,
      status: true,
      currentStage: true,
      applicant: { select: { fullName: true } },
    },
  });
  if (!row) return null;
  return {
    applicationId: row.id,
    code: row.code,
    applicantName: row.applicant.fullName,
    status: row.status,
    currentStage: row.currentStage,
  };
}
