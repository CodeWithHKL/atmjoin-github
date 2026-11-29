import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { ApplicationStatus, Track, type OfferResponse, type Stage } from "@/generated/prisma/enums";
import { parseApplicantSearch } from "@/lib/applicant-search";
import { effectiveOffer } from "@/lib/application-rules";
import { requireRecruiter } from "@/lib/auth/authz";
import { dateOnlyToString, malaysiaToday, toMalaysiaDateTime } from "@/lib/clock";
import { TIME_ZONE } from "@/lib/config";
import { prisma } from "@/lib/db";
import { buildPage, pageParamSchema, pageWindow, type Page } from "@/lib/pagination";
import { yearRange } from "@/lib/year-selection";

const filterSchema = z.object({
  q: z.string().trim().max(80).optional().catch(undefined),
  status: z.enum(ApplicationStatus).optional().catch(undefined),
  track: z.enum(Track).optional().catch(undefined),
  intakeId: z.string().min(1).max(64).optional().catch(undefined),
  year: z.coerce.number().int().min(2000).max(2100).optional().catch(undefined),
  page: pageParamSchema,
});

export interface BranchApplicantRow {
  applicantId: string;
  /** As submitted with the application shown. */
  name: string;
  /** Every application this person made to the branch, whatever the filters. */
  applicationCount: number;
  /** Their latest application that matches the filters. */
  latest: {
    applicationId: string;
    code: string;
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
  const filters = filterSchema.parse(rawFilters ?? {});
  const search = parseApplicantSearch(filters.q);
  const year = filters.year ? yearRange(filters.year) : null;

  const where: Prisma.ApplicationWhereInput = {
    intake: { branch: recruiter.branch, ...(filters.track ? { track: filters.track } : {}) },
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.intakeId ? { intakeId: filters.intakeId } : {}),
    ...(year ? { appliedAt: { gte: year.start, lt: year.end } } : {}),
    ...(search?.by === "code" ? { code: search.value } : {}),
    ...(search?.by === "ic" ? { icNumberAtApply: search.value } : {}),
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
        intake: { select: { id: true, title: true, track: true } },
      },
    }),
    prisma.application.groupBy({
      by: ["applicantId"],
      where: {
        applicantId: { in: people.map((person) => person.applicantId) },
        intake: { branch: recruiter.branch },
      },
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

/** The branch's intakes and the years it received applications in, for the filter dropdowns. */
export async function getBranchApplicantFilterOptions(): Promise<{
  intakes: { id: string; title: string; code: string }[];
  years: number[];
}> {
  const recruiter = await requireRecruiter();
  const intakes = await prisma.intake.findMany({
    where: { branch: recruiter.branch, applications: { some: {} } },
    orderBy: [{ opensAt: "desc" }, { code: "desc" }],
    select: { id: true, title: true, code: true },
  });
  const years = await prisma.$queryRaw<{ year: number }[]>`
    SELECT DISTINCT EXTRACT(YEAR FROM (a."appliedAt" AT TIME ZONE 'UTC') AT TIME ZONE ${TIME_ZONE})::int AS year
    FROM "Application" a JOIN "Intake" i ON i.id = a."intakeId"
    WHERE i.branch::text = ${recruiter.branch}
    ORDER BY year DESC`;
  return { intakes, years: years.map((row) => row.year) };
}

export interface BranchApplicantApplication {
  applicationId: string;
  code: string;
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
}

/**
 * One person's applications to the recruiter's branch, newest first, or null when they have none here.
 * Applications to other branches are left out entirely.
 */
export async function getBranchApplicant(
  applicantId: string,
): Promise<{ applications: BranchApplicantApplication[]; name: string } | null> {
  const recruiter = await requireRecruiter();
  const rows = await prisma.application.findMany({
    where: { applicantId: applicantId.slice(0, 64), intake: { branch: recruiter.branch } },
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
      intake: { select: { id: true, title: true, code: true, track: true } },
    },
  });
  if (rows.length === 0) return null;
  const today = malaysiaToday();
  return {
    name: rows[0].fullNameAtApply,
    applications: rows.map((row) => ({
      applicationId: row.id,
      code: row.code,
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
    })),
  };
}

/** appliedAt is stored in UTC; recruiters read the Malaysia date. */
function malaysiaDay(instant: Date): string {
  return toMalaysiaDateTime(instant).slice(0, 10);
}
