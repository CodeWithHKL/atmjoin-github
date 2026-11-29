import type { IntakeStatus } from "@/generated/prisma/enums";
import { summarizeApplications, type ApplicationSummary } from "@/lib/analytics";
import { requireRole } from "@/lib/auth/authz";
import { dateOnlyToString, malaysiaToday } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { INTAKE_DETAIL_INCLUDE, toIntakeDetail, type IntakeDetail } from "@/lib/queries/intake-detail";

export interface AdminIntake {
  detail: IntakeDetail;
  status: IntakeStatus;
  createdAt: Date;
  /** The recruiter who created it, for the link to their page. */
  createdBy: { id: string; fullName: string | null; email: string };
  /** Counts only: by status, offers (NO_RESPONSE derived) and places held. */
  applications: ApplicationSummary;
}

/**
 * Any intake, any status, for the super admin's read-only page: the intake's own data, who created it and how
 * its applications stand, in counts. No names or personal data; the Applicants page is where people are.
 */
export async function getIntakeForAdmin(intakeId: string): Promise<AdminIntake | null> {
  await requireRole("super_admin");
  const row = await prisma.intake.findUnique({
    where: { id: intakeId.slice(0, 64) },
    include: { ...INTAKE_DETAIL_INCLUDE, createdBy: { select: { id: true, fullName: true, email: true } } },
  });
  if (!row) return null;

  const groups = await prisma.application.groupBy({
    by: ["status", "offerResponse", "offerDeadline"],
    where: { intakeId: row.id },
    _count: { _all: true },
  });
  return {
    detail: toIntakeDetail(row),
    status: row.status,
    createdAt: row.createdAt,
    createdBy: row.createdBy,
    applications: summarizeApplications(
      groups.map((group) => ({
        status: group.status,
        offerResponse: group.offerResponse,
        offerDeadline: group.offerDeadline ? dateOnlyToString(group.offerDeadline) : null,
        count: group._count._all,
      })),
      malaysiaToday(),
    ),
  };
}
