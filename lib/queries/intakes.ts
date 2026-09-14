import { z } from "zod";
import { Branch, IntakeStatus, Track } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { requireRecruiter } from "@/lib/auth/authz";
import { malaysiaNow, systemClock, toMalaysiaDateTime, type Clock } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { intakeVisibility, type IntakeVisibility } from "@/lib/intake-rules";
import { PAGE_SIZE, buildPage, pageParamSchema, pageWindow, type Page } from "@/lib/pagination";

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

export const branchIntakeFilterSchema = z.object({
  status: z.enum(IntakeStatus).optional().catch(undefined),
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

export interface BranchIntakeRow extends PublicIntakeCard {
  status: IntakeStatus;
  applicationCount: number;
}

/** Every intake of the signed-in recruiter's own branch, any status. */
export async function listBranchIntakes(rawFilters: unknown): Promise<Page<BranchIntakeRow>> {
  const recruiter = await requireRecruiter();
  const filters = branchIntakeFilterSchema.parse(rawFilters ?? {});
  const now = malaysiaNow();

  const where: Prisma.IntakeWhereInput = {
    branch: recruiter.branch,
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.track ? { track: filters.track } : {}),
    ...(filters.q ? { title: { contains: filters.q, mode: "insensitive" } } : {}),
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
        _count: { select: { applications: true } },
      },
    }),
    prisma.intake.count({ where }),
  ]);

  const items = rows.map(({ _count, ...row }) => {
    const opensAt = toMalaysiaDateTime(row.opensAt);
    const closesAt = toMalaysiaDateTime(row.closesAt);
    return {
      ...row,
      opensAt,
      closesAt,
      visibility: intakeVisibility(opensAt, closesAt, now),
      applicationCount: _count.applications,
    };
  });
  return buildPage(items, total, filters.page);
}
