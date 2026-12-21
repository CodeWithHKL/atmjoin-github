import { z } from "zod";
import { ApplicationStatus, type Branch, type Track } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { intakeSearchWhere } from "@/lib/applicant-search";
import { countActiveApplications, effectiveOffer } from "@/lib/application-rules";
import { requireApplicant, requireRecruiter } from "@/lib/auth/authz";
import { dateOnlyToString, malaysiaToday } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { buildPage, pageParamSchema, pageWindow, type Page } from "@/lib/pagination";

const filterSchema = z.object({
  q: z.string().trim().max(80).optional().catch(undefined),
  status: z.enum(ApplicationStatus).optional().catch(undefined),
  page: pageParamSchema,
});

export interface MyApplicationRow {
  id: string;
  code: string;
  status: ApplicationStatus;
  currentStage: string;
  rejectedAtStage: string | null;
  intakeTitle: string;
  intakeCode: string;
  branch: Branch;
  track: Track;
  offer: string | null;
  offerDeadline: string | null;
}

/** The signed-in applicant's own applications. Never returns scores or medical values. */
export async function listMyApplications(rawFilters: unknown): Promise<Page<MyApplicationRow>> {
  const applicant = await requireApplicant();
  const filters = filterSchema.parse(rawFilters ?? {});
  if (!applicant.profileId) return buildPage([], 0, filters.page);

  const today = malaysiaToday();
  const where: Prisma.ApplicationWhereInput = {
    applicantId: applicant.profileId,
    ...(filters.status ? { status: filters.status } : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.application.findMany({
      where,
      orderBy: [{ appliedAt: "desc" }, { id: "asc" }],
      ...pageWindow(filters.page),
      select: {
        id: true,
        code: true,
        status: true,
        currentStage: true,
        rejectedAtStage: true,
        offerResponse: true,
        offerDeadline: true,
        intake: { select: { title: true, code: true, branch: true, track: true } },
      },
    }),
    prisma.application.count({ where }),
  ]);

  const items = rows.map((row) => {
    const offerDeadline = row.offerDeadline ? dateOnlyToString(row.offerDeadline) : null;
    return {
      id: row.id,
      code: row.code,
      status: row.status,
      currentStage: row.currentStage,
      rejectedAtStage: row.rejectedAtStage,
      intakeTitle: row.intake.title,
      intakeCode: row.intake.code,
      track: row.intake.track,
      branch: row.intake.branch,
      offer: effectiveOffer({ offerResponse: row.offerResponse, offerDeadline }, today),
      offerDeadline,
    };
  });
  return buildPage(items, total, filters.page);
}

/** Number of a profile's applications that count towards the limit. Not authorised here: pass the signed-in applicant's id. */
export async function countActiveApplicationsOf(profileId: string): Promise<number> {
  const rows = await prisma.application.findMany({
    where: { applicantId: profileId, status: { in: ["IN_PROGRESS", "SELECTED"] } },
    select: { status: true, currentStage: true, offerResponse: true, offerDeadline: true },
  });
  const facts = rows.map((row) => ({
    ...row,
    offerDeadline: row.offerDeadline ? dateOnlyToString(row.offerDeadline) : null,
  }));
  return countActiveApplications(facts, malaysiaToday());
}

/** Number of active applications of the signed-in applicant. */
export async function getMyActiveApplicationCount(): Promise<number> {
  const applicant = await requireApplicant();
  return applicant.profileId ? countActiveApplicationsOf(applicant.profileId) : 0;
}

export interface BranchApplicantRow {
  id: string;
  code: string;
  status: ApplicationStatus;
  currentStage: string;
  // Name only. IC number, phone, address and medical data never appear in lists.
  applicantName: string;
  appliedAt: Date;
}

/** Applicants for one intake, only if it belongs to the recruiter's branch. */
export async function listIntakeApplicants(
  intakeId: string,
  rawFilters: unknown,
): Promise<Page<BranchApplicantRow> | null> {
  const recruiter = await requireRecruiter();
  const filters = filterSchema.parse(rawFilters ?? {});

  const intake = await prisma.intake.findFirst({
    where: { id: intakeId, branch: recruiter.branch },
    select: { id: true },
  });
  if (!intake) return null;

  const where: Prisma.ApplicationWhereInput = {
    intakeId: intake.id,
    ...(filters.status ? { status: filters.status } : {}),
    ...intakeSearchWhere(filters.q),
  };
  const [rows, total] = await Promise.all([
    prisma.application.findMany({
      where,
      orderBy: [{ orderNo: "asc" }],
      ...pageWindow(filters.page),
      select: {
        id: true,
        code: true,
        status: true,
        currentStage: true,
        appliedAt: true,
        fullNameAtApply: true,
      },
    }),
    prisma.application.count({ where }),
  ]);

  const items = rows.map(({ fullNameAtApply, ...row }) => ({
    ...row,
    applicantName: fullNameAtApply,
  }));
  return buildPage(items, total, filters.page);
}
