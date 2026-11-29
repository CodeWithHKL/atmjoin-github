import type { ApplicationStatus, EducationLevel, Gender, Stage } from "@/generated/prisma/enums";
import { dateOnlyToString } from "@/lib/clock";
import { requireRecruiter } from "@/lib/auth/authz";
import { prisma } from "@/lib/db";

export interface ApplicantSummary {
  applicationId: string;
  /** For the link to all of this person's applications to the branch. */
  applicantId: string;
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
      applicantId: true,
      status: true,
      currentStage: true,
      fullNameAtApply: true,
    },
  });
  if (!row) return null;
  return {
    applicationId: row.id,
    applicantId: row.applicantId,
    code: row.code,
    applicantName: row.fullNameAtApply,
    status: row.status,
    currentStage: row.currentStage,
  };
}

/** What the applicant submitted about themselves with this application, IC number included. */
export interface SubmittedApplicantDetails {
  fullName: string;
  /** The applicant's login email, the way to contact them. Never shown in list views. */
  email: string;
  icNumber: string;
  /** YYYY-MM-DD */
  dateOfBirth: string;
  gender: Gender;
  citizenMalaysian: boolean;
  education: EducationLevel;
  cgpa: number | null;
}

/**
 * The application's own copy of the profile, for a recruiter of the intake's branch. Recruiters read
 * the IC number directly here (owner's decision 2026-11-30); it still never appears in list views.
 */
export async function getSubmittedApplicantDetails(
  intakeId: string,
  applicationId: string,
): Promise<SubmittedApplicantDetails | null> {
  const recruiter = await requireRecruiter();
  const row = await prisma.application.findFirst({
    where: { id: applicationId, intakeId, intake: { branch: recruiter.branch } },
    select: {
      fullNameAtApply: true,
      icNumberAtApply: true,
      dateOfBirthAtApply: true,
      genderAtApply: true,
      citizenMalaysianAtApply: true,
      educationAtApply: true,
      cgpaAtApply: true,
      applicant: { select: { user: { select: { email: true } } } },
    },
  });
  if (!row) return null;
  return {
    fullName: row.fullNameAtApply,
    email: row.applicant.user.email,
    icNumber: row.icNumberAtApply,
    dateOfBirth: dateOnlyToString(row.dateOfBirthAtApply),
    gender: row.genderAtApply,
    citizenMalaysian: row.citizenMalaysianAtApply,
    education: row.educationAtApply,
    cgpa: row.cgpaAtApply ? row.cgpaAtApply.toNumber() : null,
  };
}
