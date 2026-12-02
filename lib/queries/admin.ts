import { z } from "zod";
import {
  Branch,
  IntakeStatus,
  Role,
  type ApplicationStatus,
  type Stage,
  type Track,
} from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { requireRole } from "@/lib/auth/authz";
import { malaysiaToday, toDateOnly } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { ALL_TRACKS } from "@/lib/track-selection";
import { yearRange } from "@/lib/year-selection";
import { buildPage, pageParamSchema, pageWindow, type Page } from "@/lib/pagination";

// ---- Recruiter accounts ---------------------------------------------------

const recruiterFilterSchema = z.object({
  branch: z.enum(Branch).optional().catch(undefined),
  active: z.preprocess(
    (value) =>
      value === "true" || value === true
        ? true
        : value === "false" || value === false
          ? false
          : undefined,
    z.boolean().optional(),
  ),
  q: z.string().trim().max(80).optional().catch(undefined),
  page: pageParamSchema,
});

export interface RecruiterRow {
  id: string;
  email: string;
  fullName: string;
  serviceNumber: string;
  branch: Branch;
  active: boolean;
  createdAt: Date;
}

export async function listRecruiters(rawFilters: unknown): Promise<Page<RecruiterRow>> {
  await requireRole("super_admin");
  const filters = recruiterFilterSchema.parse(rawFilters ?? {});
  const where: Prisma.UserWhereInput = {
    role: "recruiter",
    ...(filters.branch ? { branch: filters.branch } : {}),
    ...(filters.active !== undefined ? { active: filters.active } : {}),
    // Part of the email, the name or the service number
    ...(filters.q
      ? {
          OR: [
            { email: { contains: filters.q, mode: "insensitive" } },
            { fullName: { contains: filters.q, mode: "insensitive" } },
            { serviceNumber: { contains: filters.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      ...pageWindow(filters.page),
      select: {
        id: true,
        email: true,
        fullName: true,
        serviceNumber: true,
        branch: true,
        active: true,
        createdAt: true,
      },
    }),
    prisma.user.count({ where }),
  ]);
  // Branch, name and service number are guaranteed for recruiters by database CHECK constraints.
  const items = rows.map((row) => ({
    ...row,
    branch: row.branch as Branch,
    fullName: row.fullName ?? "",
    serviceNumber: row.serviceNumber ?? "",
  }));
  return buildPage(items, total, filters.page);
}

export interface RecruiterDetail {
  id: string;
  email: string;
  fullName: string;
  serviceNumber: string;
  branch: Branch;
  active: boolean;
  createdAt: Date;
  /** When the current password was set: at creation or by the latest reset. */
  passwordSetAt: Date;
  intakesCreated: number;
  resultsEntered: number;
  /** Their latest entries in the audit log, newest first. Field names only, never values. */
  recentActivity: { id: string; at: Date; action: string; entityType: string; entityId: string }[];
}

/** One recruiter account for the super admin's details page, or null when it is not a recruiter. */
export async function getRecruiterDetail(userId: string): Promise<RecruiterDetail | null> {
  await requireRole("super_admin");
  const user = await prisma.user.findFirst({
    where: { id: userId.slice(0, 64), role: "recruiter" },
    select: {
      id: true,
      email: true,
      fullName: true,
      serviceNumber: true,
      branch: true,
      active: true,
      createdAt: true,
      _count: { select: { intakesCreated: true, enteredResults: true } },
    },
  });
  if (!user) return null;
  const [lastPasswordSet, recentActivity] = await Promise.all([
    prisma.auditLog.findFirst({
      where: {
        entityType: "User",
        entityId: user.id,
        action: { in: ["recruiter.create", "recruiter.reset_password"] },
      },
      orderBy: { at: "desc" },
      select: { at: true },
    }),
    prisma.auditLog.findMany({
      where: { actorId: user.id },
      orderBy: [{ at: "desc" }, { id: "asc" }],
      take: 10,
      select: { id: true, at: true, action: true, entityType: true, entityId: true },
    }),
  ]);
  return {
    id: user.id,
    email: user.email,
    // Branch, name and service number are guaranteed for recruiters by database CHECK constraints.
    fullName: user.fullName ?? "",
    serviceNumber: user.serviceNumber ?? "",
    branch: user.branch as Branch,
    active: user.active,
    createdAt: user.createdAt,
    passwordSetAt: lastPasswordSet?.at ?? user.createdAt,
    intakesCreated: user._count.intakesCreated,
    resultsEntered: user._count.enteredResults,
    recentActivity,
  };
}

// ---- Cross-branch metrics -------------------------------------------------

export interface BranchMetrics {
  intakesByStatus: Record<IntakeStatus, number>;
  applicationsByStatus: Record<ApplicationStatus, number>;
  /** In-progress applications by the stage they are at now. */
  inProgressByStage: Record<Stage, number>;
  /** Offer states of selected applications; NO_RESPONSE is derived from the deadline. */
  offers: { PENDING: number; ACCEPTED: number; DECLINED: number; NO_RESPONSE: number };
}

function emptyMetrics(): BranchMetrics {
  return {
    intakesByStatus: { DRAFT: 0, PUBLISHED: 0, COMPLETED: 0, CANCELLED: 0 },
    applicationsByStatus: { IN_PROGRESS: 0, SELECTED: 0, WAITLISTED: 0, REJECTED: 0, WITHDRAWN: 0 },
    inProgressByStage: { VERIFICATION: 0, APTITUDE: 0, MEDICAL: 0, PHYSICAL: 0, INTERVIEW: 0 },
    offers: { PENDING: 0, ACCEPTED: 0, DECLINED: 0, NO_RESPONSE: 0 },
  };
}

/** Counts only. No names, IC numbers or any other personal data leave this function. */
export async function getCrossBranchMetrics(
  // Only intakes that opened in this range (see lib/year-selection.ts); every intake when omitted
  range: { start: Date; end: Date } = yearRange("all"),
  // Only intakes of these tracks; every track when omitted
  tracks: readonly Track[] = ALL_TRACKS,
): Promise<Record<Branch, BranchMetrics>> {
  await requireRole("super_admin");
  const today = toDateOnly(malaysiaToday());
  const { start, end } = range;

  const [intakes, applications, stages, offers] = await Promise.all([
    prisma.$queryRaw<{ branch: Branch; status: IntakeStatus; count: number }[]>`
      SELECT branch, status, COUNT(*)::int AS count FROM "Intake"
      WHERE "opensAt" >= ${start} AND "opensAt" < ${end} AND track::text = ANY(${tracks}::text[])
      GROUP BY branch, status`,
    prisma.$queryRaw<{ branch: Branch; status: ApplicationStatus; count: number }[]>`
      SELECT i.branch, a.status, COUNT(*)::int AS count
      FROM "Application" a JOIN "Intake" i ON i.id = a."intakeId"
      WHERE i."opensAt" >= ${start} AND i."opensAt" < ${end} AND i.track::text = ANY(${tracks}::text[])
      GROUP BY i.branch, a.status`,
    prisma.$queryRaw<{ branch: Branch; stage: Stage; count: number }[]>`
      SELECT i.branch, a."currentStage" AS stage, COUNT(*)::int AS count
      FROM "Application" a JOIN "Intake" i ON i.id = a."intakeId"
      WHERE a.status = 'IN_PROGRESS' AND i."opensAt" >= ${start} AND i."opensAt" < ${end}
        AND i.track::text = ANY(${tracks}::text[])
      GROUP BY i.branch, a."currentStage"`,
    prisma.$queryRaw<{ branch: Branch; offer: keyof BranchMetrics["offers"]; count: number }[]>`
      SELECT i.branch,
        CASE WHEN a."offerResponse" = 'PENDING' AND a."offerDeadline" < ${today}::date
             THEN 'NO_RESPONSE' ELSE a."offerResponse"::text END AS offer,
        COUNT(*)::int AS count
      FROM "Application" a JOIN "Intake" i ON i.id = a."intakeId"
      WHERE a.status = 'SELECTED' AND a."offerResponse" IS NOT NULL
        AND i."opensAt" >= ${start} AND i."opensAt" < ${end} AND i.track::text = ANY(${tracks}::text[])
      GROUP BY i.branch, offer`,
  ]);

  const result: Record<Branch, BranchMetrics> = {
    ARMY: emptyMetrics(),
    NAVY: emptyMetrics(),
    AIR_FORCE: emptyMetrics(),
  };
  for (const row of intakes) result[row.branch].intakesByStatus[row.status] = row.count;
  for (const row of applications) result[row.branch].applicationsByStatus[row.status] = row.count;
  for (const row of stages) result[row.branch].inProgressByStage[row.stage] = row.count;
  for (const row of offers) result[row.branch].offers[row.offer] = row.count;
  return result;
}

// ---- Audit log ------------------------------------------------------------

const dateField = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined);

const auditFilterSchema = z.object({
  /** One search over the actor's email, the action, the entity type and the start of the entity id. */
  q: z.string().trim().max(80).optional().catch(undefined),
  actorRole: z.enum(Role).optional().catch(undefined),
  from: dateField,
  to: dateField,
  page: pageParamSchema,
});

export interface AuditRow {
  id: string;
  at: Date;
  actorRole: Role | null;
  actorEmail: string | null;
  /** Recruiters only: the person's name, shown with their email. */
  actorName: string | null;
  action: string;
  entityType: string;
  entityId: string;
  /** Field names only, never values. */
  changedFields: string[];
}

/** Newest first. Read-only: the table itself rejects UPDATE and DELETE. */
export async function listAuditLog(rawFilters: unknown): Promise<Page<AuditRow>> {
  await requireRole("super_admin");
  const filters = auditFilterSchema.parse(rawFilters ?? {});

  // Part of a word anywhere, any case; a row matches if any of the four does
  const where: Prisma.AuditLogWhereInput = {
    ...(filters.q
      ? {
          OR: [
            { actor: { email: { contains: filters.q, mode: "insensitive" } } },
            { actor: { fullName: { contains: filters.q, mode: "insensitive" } } },
            { action: { contains: filters.q, mode: "insensitive" } },
            { entityType: { contains: filters.q, mode: "insensitive" } },
            { entityId: { startsWith: filters.q } },
          ],
        }
      : {}),
    ...(filters.actorRole ? { actorRole: filters.actorRole } : {}),
    ...(filters.from || filters.to
      ? {
          at: {
            // Malaysia calendar days, inclusive at both ends.
            ...(filters.from ? { gte: new Date(`${filters.from}T00:00:00+08:00`) } : {}),
            ...(filters.to
              ? { lt: new Date(new Date(`${filters.to}T00:00:00+08:00`).getTime() + 86_400_000) }
              : {}),
          },
        }
      : {}),
  };

  const [rows, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: [{ at: "desc" }, { id: "asc" }],
      ...pageWindow(filters.page),
      include: { actor: { select: { email: true, fullName: true } } },
    }),
    prisma.auditLog.count({ where }),
  ]);
  const items = rows.map((row) => ({
    id: row.id,
    at: row.at,
    actorRole: row.actorRole,
    actorEmail: row.actor?.email ?? null,
    actorName: row.actor?.fullName ?? null,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    changedFields: row.changedFields,
  }));
  return buildPage(items, total, filters.page);
}
