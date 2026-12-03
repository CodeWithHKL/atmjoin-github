import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import {
  ApplicationStatus,
  Branch,
  Track,
  type DocumentKind,
  type EducationLevel,
  type Gender,
  type OfferResponse,
  type ResultOutcome,
  type Stage,
} from "@/generated/prisma/enums";
import { parseApplicantSearch } from "@/lib/applicant-search";
import { effectiveOffer } from "@/lib/application-rules";
import { requireRecruiter, requireRole } from "@/lib/auth/authz";
import { dateOnlyToString, malaysiaToday, toMalaysiaDateTime } from "@/lib/clock";
import { TIME_ZONE } from "@/lib/config";
import { prisma } from "@/lib/db";
import { buildPage, pageParamSchema, pageWindow, type Page } from "@/lib/pagination";
import { yearRange } from "@/lib/year-selection";

// Recruiters see one branch, always their own. The super admin sees every branch and may narrow to one.
type Scope = { branch: Branch } | { branch: null };

const filterSchema = z.object({
  q: z.string().trim().max(80).optional().catch(undefined),
  track: z.enum(Track).optional().catch(undefined),
  intakeId: z.string().min(1).max(64).optional().catch(undefined),
  year: z.coerce.number().int().min(2000).max(2100).optional().catch(undefined),
  /** Only the super admin's list uses it; a recruiter is always held to their own branch. */
  branch: z.enum(Branch).optional().catch(undefined),
  page: pageParamSchema,
});

export interface BranchApplicantRow {
  applicantId: string;
  /** As submitted with the application shown. */
  name: string;
  /** Every application this person made within the scope (their branch, or all), whatever the filters. */
  applicationCount: number;
  /** Their latest application that matches the filters. */
  latest: {
    applicationId: string;
    code: string;
    branch: Branch;
    intakeId: string;
    intakeTitle: string;
    track: Track;
    status: ApplicationStatus;
    currentStage: Stage;
    /** YYYY-MM-DD, Malaysia time. */
    appliedOn: string;
  };
}

/**
 * Everyone who applied to the recruiter's branch, one row per person, newest first. A person is listed
 * when any of their applications to the branch matches the filters. Names only: IC numbers, phone and
 * address never appear in this list, though a whole IC number can be searched for.
 */
export async function listBranchApplicants(rawFilters: unknown): Promise<Page<BranchApplicantRow>> {
  const recruiter = await requireRecruiter();
  return listApplicants(
    { branch: recruiter.branch },
    { ...filterSchema.parse(rawFilters ?? {}), branch: undefined },
  );
}

/** The same list for the super admin, across every branch (or the one in `branch`). */
export async function listAllApplicants(rawFilters: unknown): Promise<Page<BranchApplicantRow>> {
  await requireRole("super_admin");
  const filters = filterSchema.parse(rawFilters ?? {});
  return listApplicants({ branch: filters.branch ?? null }, filters);
}

async function listApplicants(
  scope: Scope,
  filters: z.infer<typeof filterSchema>,
): Promise<Page<BranchApplicantRow>> {
  const search = parseApplicantSearch(filters.q);
  const year = filters.year ? yearRange(filters.year) : null;
  const inScope: Prisma.IntakeWhereInput = scope.branch ? { branch: scope.branch } : {};

  const where: Prisma.ApplicationWhereInput = {
    intake: { ...inScope, ...(filters.track ? { track: filters.track } : {}) },
    ...(filters.intakeId ? { intakeId: filters.intakeId } : {}),
    ...(year ? { appliedAt: { gte: year.start, lt: year.end } } : {}),
    ...(search?.by === "code" ? { code: search.value } : {}),
    ...(search?.by === "ic" ? { icNumberAtApply: search.value } : {}),
    ...(search?.by === "email"
      ? { applicant: { user: { email: { contains: search.value, mode: "insensitive" } } } }
      : {}),
    ...(search?.by === "name"
      ? { fullNameAtApply: { contains: search.value, mode: "insensitive" } }
      : {}),
  };

  // One group per person; orderNo grows with every application, so its maximum is the person's latest
  const [people, matching] = await Promise.all([
    prisma.application.groupBy({
      by: ["applicantId"],
      where,
      _max: { orderNo: true },
      orderBy: { _max: { orderNo: "desc" } },
      ...pageWindow(filters.page),
    }),
    prisma.application.groupBy({ by: ["applicantId"], where }),
  ]);
  const latestOrderNos = people.flatMap((person) =>
    person._max.orderNo === null ? [] : [person._max.orderNo],
  );

  const [latest, counts] = await Promise.all([
    prisma.application.findMany({
      where: { orderNo: { in: latestOrderNos } },
      select: {
        id: true,
        code: true,
        applicantId: true,
        status: true,
        currentStage: true,
        appliedAt: true,
        fullNameAtApply: true,
        intake: { select: { id: true, title: true, track: true, branch: true } },
      },
    }),
    prisma.application.groupBy({
      by: ["applicantId"],
      where: { applicantId: { in: people.map((person) => person.applicantId) }, intake: inScope },
      _count: { _all: true },
    }),
  ]);

  const items = people.flatMap((person): BranchApplicantRow[] => {
    const row = latest.find((application) => application.applicantId === person.applicantId);
    if (!row) return [];
    return [
      {
        applicantId: person.applicantId,
        name: row.fullNameAtApply,
        applicationCount:
          counts.find((count) => count.applicantId === person.applicantId)?._count._all ?? 1,
        latest: {
          applicationId: row.id,
          code: row.code,
          branch: row.intake.branch,
          intakeId: row.intake.id,
          intakeTitle: row.intake.title,
          track: row.intake.track,
          status: row.status,
          currentStage: row.currentStage,
          appliedOn: malaysiaDay(row.appliedAt),
        },
      },
    ];
  });
  return buildPage(items, matching.length, filters.page);
}

export interface ApplicantFilterOptions {
  intakes: { id: string; title: string; code: string; branch: Branch }[];
  years: number[];
}

/** The recruiter's branch's intakes, and the years it received applications in. */
export async function getBranchApplicantFilterOptions(): Promise<ApplicantFilterOptions> {
  const recruiter = await requireRecruiter();
  return filterOptions({ branch: recruiter.branch });
}

/** The same choices across every branch, for the super admin. */
export async function getAllApplicantFilterOptions(): Promise<ApplicantFilterOptions> {
  await requireRole("super_admin");
  return filterOptions({ branch: null });
}

async function filterOptions(scope: Scope): Promise<ApplicantFilterOptions> {
  const intakes = await prisma.intake.findMany({
    // Every intake in scope, so the one a link filters by is always in the list even before anyone applies
    where: scope.branch ? { branch: scope.branch } : {},
    orderBy: [{ opensAt: "desc" }, { code: "desc" }],
    select: { id: true, title: true, code: true, branch: true },
  });
  // appliedAt is stored in UTC without a zone, so it is read as UTC first, then as Malaysia time
  const years = scope.branch
    ? await prisma.$queryRaw<{ year: number }[]>`
        SELECT DISTINCT EXTRACT(YEAR FROM (a."appliedAt" AT TIME ZONE 'UTC') AT TIME ZONE ${TIME_ZONE})::int AS year
        FROM "Application" a JOIN "Intake" i ON i.id = a."intakeId"
        WHERE i.branch::text = ${scope.branch}
        ORDER BY year DESC`
    : await prisma.$queryRaw<{ year: number }[]>`
        SELECT DISTINCT EXTRACT(YEAR FROM (a."appliedAt" AT TIME ZONE 'UTC') AT TIME ZONE ${TIME_ZONE})::int AS year
        FROM "Application" a
        ORDER BY year DESC`;
  return { intakes, years: years.map((row) => row.year) };
}

export interface ApplicantMedical {
  outcome: ResultOutcome;
  heightCm: number | null;
  weightKg: number | null;
  fitForService: boolean | null;
  doctorNote: string | null;
}

export interface BranchApplicantApplication {
  applicationId: string;
  code: string;
  branch: Branch;
  intakeId: string;
  intakeTitle: string;
  intakeCode: string;
  track: Track;
  status: ApplicationStatus;
  currentStage: Stage;
  rejectedAtStage: Stage | null;
  /** NO_RESPONSE is derived from the deadline. */
  offer: OfferResponse | "NO_RESPONSE" | null;
  /** YYYY-MM-DD, Malaysia time. */
  appliedOn: string;
  /** Only on the super admin's page, which has no per-intake page to open; null until it is entered. */
  medical?: ApplicantMedical | null;
  /** Only on the super admin's page: the files sent with this application (never the storage path). */
  documents?: ApplicantSentDocument[];
}

export interface ApplicantSentDocument {
  id: string;
  kind: DocumentKind;
  fileName: string;
}

/** What the applicant submitted about themselves with their latest application in scope, IC number included. */
export interface ApplicantSubmittedDetails {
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

export interface ApplicantRecord {
  name: string;
  details: ApplicantSubmittedDetails;
  applications: BranchApplicantApplication[];
}

/**
 * One person's applications to the recruiter's branch, newest first, or null when they have none here.
 * Applications to other branches are left out entirely.
 */
export async function getBranchApplicant(applicantId: string): Promise<ApplicantRecord | null> {
  const recruiter = await requireRecruiter();
  return applicantRecord({ branch: recruiter.branch }, applicantId, false);
}

/** One person's applications to every branch, with each Medical result, for the super admin. */
export async function getApplicantForAdmin(applicantId: string): Promise<ApplicantRecord | null> {
  await requireRole("super_admin");
  return applicantRecord({ branch: null }, applicantId, true);
}

async function applicantRecord(
  scope: Scope,
  applicantId: string,
  withMedical: boolean,
): Promise<ApplicantRecord | null> {
  const rows = await prisma.application.findMany({
    where: {
      applicantId: applicantId.slice(0, 64),
      ...(scope.branch ? { intake: { branch: scope.branch } } : {}),
    },
    orderBy: { orderNo: "desc" },
    select: {
      id: true,
      code: true,
      status: true,
      currentStage: true,
      rejectedAtStage: true,
      offerResponse: true,
      offerDeadline: true,
      appliedAt: true,
      fullNameAtApply: true,
      icNumberAtApply: true,
      dateOfBirthAtApply: true,
      genderAtApply: true,
      citizenMalaysianAtApply: true,
      educationAtApply: true,
      cgpaAtApply: true,
      intake: { select: { id: true, title: true, code: true, track: true, branch: true } },
      applicant: { select: { user: { select: { email: true } } } },
    },
  });
  if (rows.length === 0) return null;
  // Only the super admin's page reads Medical values here; recruiters read them on the stage pages
  const medicals = withMedical
    ? await prisma.stageResult.findMany({
        where: { applicationId: { in: rows.map((row) => row.id) }, stage: "MEDICAL" },
        select: {
          applicationId: true,
          outcome: true,
          heightCm: true,
          weightKg: true,
          fitForService: true,
          doctorNote: true,
        },
      })
    : [];
  const sentDocuments = withMedical
    ? await prisma.applicationDocument.findMany({
        where: { applicationId: { in: rows.map((row) => row.id) } },
        orderBy: [{ kind: "asc" }, { id: "asc" }],
        select: { applicationId: true, document: { select: { id: true, kind: true, fileName: true } } },
      })
    : [];
  const today = malaysiaToday();
  const [latest] = rows;
  return {
    name: latest.fullNameAtApply,
    details: {
      fullName: latest.fullNameAtApply,
      email: latest.applicant.user.email,
      icNumber: latest.icNumberAtApply,
      dateOfBirth: dateOnlyToString(latest.dateOfBirthAtApply),
      gender: latest.genderAtApply,
      citizenMalaysian: latest.citizenMalaysianAtApply,
      education: latest.educationAtApply,
      cgpa: latest.cgpaAtApply ? latest.cgpaAtApply.toNumber() : null,
    },
    applications: rows.map((row): BranchApplicantApplication => {
      const medical = medicals.find((result) => result.applicationId === row.id);
      return {
        applicationId: row.id,
        code: row.code,
        branch: row.intake.branch,
        intakeId: row.intake.id,
        intakeTitle: row.intake.title,
        intakeCode: row.intake.code,
        track: row.intake.track,
        status: row.status,
        currentStage: row.currentStage,
        rejectedAtStage: row.rejectedAtStage,
        offer: effectiveOffer(
          {
            offerResponse: row.offerResponse,
            offerDeadline: row.offerDeadline ? dateOnlyToString(row.offerDeadline) : null,
          },
          today,
        ),
        appliedOn: malaysiaDay(row.appliedAt),
        ...(withMedical
          ? {
              medical: medical
                ? {
                    outcome: medical.outcome,
                    heightCm: medical.heightCm,
                    weightKg: medical.weightKg ? medical.weightKg.toNumber() : null,
                    fitForService: medical.fitForService,
                    doctorNote: medical.doctorNote,
                  }
                : null,
              documents: sentDocuments
                .filter((entry) => entry.applicationId === row.id)
                .map((entry) => entry.document),
            }
          : {}),
      };
    }),
  };
}

/** appliedAt is stored in UTC; staff read the Malaysia date. */
function malaysiaDay(instant: Date): string {
  return toMalaysiaDateTime(instant).slice(0, 10);
}
