import { z } from "zod";
import { Branch, IntakeStatus, Stage, Track } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { requireRecruiter, requireRole } from "@/lib/auth/authz";
import { malaysiaNow, systemClock, toMalaysiaDateTime, type Clock } from "@/lib/clock";
import { prisma } from "@/lib/db";
import type { OpenIntake } from "@/lib/fit";
import { intakeVisibility, type IntakeVisibility } from "@/lib/intake-rules";
import { PAGE_SIZE, buildPage, pageParamSchema, pageWindow, type Page } from "@/lib/pagination";
import { currentIntakeStage, previousStage, type IntakeCurrentStage } from "@/lib/pipeline";

const searchSchema = z.string().trim().max(80).optional().catch(undefined);

export const publicIntakeFilterSchema = z.object({
  branch: z.enum(Branch).optional().catch(undefined),
  track: z.enum(Track).optional().catch(undefined),
  // Closed intakes sit behind this archive filter.
  archive: z.preprocess((value) => value === true || value === "true", z.boolean()),
  // "closed" is the archive; "open" and "soon" narrow the default view.
  status: z.enum(["open", "soon", "closed"]).optional().catch(undefined),
  q: searchSchema,
  page: pageParamSchema,
});

export const INTAKE_STAGE_FILTERS = [...Object.values(Stage), "FINISHED"] as const;

export const branchIntakeFilterSchema = z.object({
  /** Only the super admin's list uses it; a recruiter is always held to their own branch. */
  branch: z.enum(Branch).optional().catch(undefined),
  status: z.enum(IntakeStatus).optional().catch(undefined),
  stage: z.enum(INTAKE_STAGE_FILTERS).optional().catch(undefined),
  track: z.enum(Track).optional().catch(undefined),
  q: searchSchema,
  page: pageParamSchema,
});

export interface PublicIntakeCard {
  id: string;
  code: string;
  branch: Branch;
  track: Track;
  title: string;
  quota: number;
  /** Malaysia wall-clock YYYY-MM-DDTHH:mm. */
  opensAt: string;
  closesAt: string;
  location: string;
  visibility: IntakeVisibility;
}

/** Published intakes for visitors and applicants. Never exposes drafts or staff data. */
export async function listPublicIntakes(
  rawFilters: unknown,
  pageSize: number = PAGE_SIZE,
  clock: Clock = systemClock,
): Promise<Page<PublicIntakeCard>> {
  const filters = publicIntakeFilterSchema.parse(rawFilters ?? {});
  const now = malaysiaNow(clock);
  const nowInstant = clock();
  const archive = filters.archive || filters.status === "closed";
  const timing: Prisma.IntakeWhereInput = archive
    ? { closesAt: { lt: nowInstant } }
    : filters.status === "open"
      ? { opensAt: { lte: nowInstant }, closesAt: { gte: nowInstant } }
      : filters.status === "soon"
        ? { opensAt: { gt: nowInstant } }
        : { closesAt: { gte: nowInstant } };

  const where: Prisma.IntakeWhereInput = {
    status: "PUBLISHED",
    ...(filters.branch ? { branch: filters.branch } : {}),
    ...(filters.track ? { track: filters.track } : {}),
    ...(filters.q ? { title: { contains: filters.q, mode: "insensitive" } } : {}),
    // Default view: open or opening soon. Archive: already closed.
    ...timing,
  };

  const [rows, total] = await Promise.all([
    prisma.intake.findMany({
      where,
      // Closing soonest first; the archive shows the most recently closed first.
      orderBy: [{ closesAt: archive ? "desc" : "asc" }, { id: "asc" }],
      ...pageWindow(filters.page, pageSize),
      select: {
        id: true,
        code: true,
        branch: true,
        track: true,
        title: true,
        quota: true,
        opensAt: true,
        closesAt: true,
        location: true,
      },
    }),
    prisma.intake.count({ where }),
  ]);

  const items = rows.map((row) => {
    const opensAt = toMalaysiaDateTime(row.opensAt);
    const closesAt = toMalaysiaDateTime(row.closesAt);
    return { ...row, opensAt, closesAt, visibility: intakeVisibility(opensAt, closesAt, now) };
  });
  return buildPage(items, total, filters.page, pageSize);
}

/** Open published intakes with their public criteria, for Find Your Fit. */
export async function listOpenIntakeCriteria(clock: Clock = systemClock): Promise<OpenIntake[]> {
  const now = clock();
  const rows = await prisma.intake.findMany({
    where: { status: "PUBLISHED", opensAt: { lte: now }, closesAt: { gte: now } },
    orderBy: [{ closesAt: "asc" }, { id: "asc" }],
    select: {
      code: true,
      title: true,
      branch: true,
      track: true,
      ageMin: true,
      ageMax: true,
      minEducation: true,
      minCgpa: true,
      closesAt: true,
    },
  });
  return rows.map((row) => ({
    ...row,
    minCgpa: row.minCgpa ? row.minCgpa.toNumber() : null,
    closesAt: toMalaysiaDateTime(row.closesAt),
  }));
}

export interface BranchIntakeRow extends PublicIntakeCard {
  status: IntakeStatus;
  applicationCount: number;
  /** Null for drafts: they are not running yet. */
  currentStage: IntakeCurrentStage | null;
}

/** Matches intakes whose first unfinalized stage is this one. Stages finalize in order, so the previous one being finalized is enough. */
function currentStageWhere(stage: IntakeCurrentStage): Prisma.IntakeWhereInput {
  if (stage === "FINISHED") return { stages: { some: { stage: "INTERVIEW", finalizedAt: { not: null } } } };
  const previous = previousStage(stage);
  return {
    // A draft has nothing finalized, so it would otherwise count as sitting at Verification.
    status: { not: "DRAFT" },
    AND: [
      { stages: { some: { stage, finalizedAt: null } } },
      ...(previous ? [{ stages: { some: { stage: previous, finalizedAt: { not: null } } } }] : []),
    ],
  };
}

/** Every intake of the signed-in recruiter's own branch, any status. */
export async function listBranchIntakes(rawFilters: unknown): Promise<Page<BranchIntakeRow>> {
  const recruiter = await requireRecruiter();
  return listIntakes(recruiter.branch, branchIntakeFilterSchema.parse(rawFilters ?? {}));
}

/** Every intake of every branch (or the one in `branch`), any status, for the super admin's read-only view. */
export async function listAllIntakes(rawFilters: unknown): Promise<Page<BranchIntakeRow>> {
  await requireRole("super_admin");
  const filters = branchIntakeFilterSchema.parse(rawFilters ?? {});
  return listIntakes(filters.branch ?? null, filters);
}

async function listIntakes(
  branch: Branch | null,
  filters: z.infer<typeof branchIntakeFilterSchema>,
): Promise<Page<BranchIntakeRow>> {
  const now = malaysiaNow();

  const where: Prisma.IntakeWhereInput = {
    ...(branch ? { branch } : {}),
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.track ? { track: filters.track } : {}),
    // Part of the title, or the intake code
    ...(filters.q
      ? {
          OR: [
            { title: { contains: filters.q, mode: "insensitive" } },
            { code: { contains: filters.q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(filters.stage ? { AND: [currentStageWhere(filters.stage)] } : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.intake.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      ...pageWindow(filters.page),
      select: {
        id: true,
        code: true,
        branch: true,
        track: true,
        title: true,
        quota: true,
        opensAt: true,
        closesAt: true,
        location: true,
        status: true,
        stages: { select: { stage: true, finalizedAt: true } },
        _count: { select: { applications: true } },
      },
    }),
    prisma.intake.count({ where }),
  ]);

  const items = rows.map(({ _count, stages, ...row }) => {
    const opensAt = toMalaysiaDateTime(row.opensAt);
    const closesAt = toMalaysiaDateTime(row.closesAt);
    return {
      ...row,
      opensAt,
      closesAt,
      visibility: intakeVisibility(opensAt, closesAt, now),
      applicationCount: _count.applications,
      currentStage: row.status === "DRAFT" ? null : currentIntakeStage(stages),
    };
  });
  return buildPage(items, total, filters.page);
}
