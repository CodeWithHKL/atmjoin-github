import { z } from "zod";
import { Branch, IntakeStatus, Track } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { requireRecruiter } from "@/lib/auth/authz";
import { dateOnlyToString, malaysiaToday, systemClock, toDateOnly, type Clock } from "@/lib/clock";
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
  opensOn: string;
  closesOn: string;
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
  const today = malaysiaToday(clock);
  const todayDate = toDateOnly(today);
  const archive = filters.archive || filters.status === "closed";
  const timing: Prisma.IntakeWhereInput = archive
    ? { closesOn: { lt: todayDate } }
    : filters.status === "open"
      ? { opensOn: { lte: todayDate }, closesOn: { gte: todayDate } }
      : filters.status === "soon"
        ? { opensOn: { gt: todayDate } }
        : { closesOn: { gte: todayDate } };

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
      orderBy: [{ closesOn: archive ? "desc" : "asc" }, { id: "asc" }],
      ...pageWindow(filters.page, pageSize),
      select: {
        id: true,
        code: true,
        branch: true,
        track: true,
        title: true,
        quota: true,
        opensOn: true,
        closesOn: true,
        location: true,
      },
    }),
    prisma.intake.count({ where }),
  ]);

  const items = rows.map((row) => {
    const opensOn = dateOnlyToString(row.opensOn);
    const closesOn = dateOnlyToString(row.closesOn);
    return { ...row, opensOn, closesOn, visibility: intakeVisibility(opensOn, closesOn, today) };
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
  const today = malaysiaToday();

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
        opensOn: true,
        closesOn: true,
        location: true,
        status: true,
        _count: { select: { applications: true } },
      },
    }),
    prisma.intake.count({ where }),
  ]);

  const items = rows.map(({ _count, ...row }) => {
    const opensOn = dateOnlyToString(row.opensOn);
    const closesOn = dateOnlyToString(row.closesOn);
    return {
      ...row,
      opensOn,
      closesOn,
      visibility: intakeVisibility(opensOn, closesOn, today),
      applicationCount: _count.applications,
    };
  });
  return buildPage(items, total, filters.page);
}
