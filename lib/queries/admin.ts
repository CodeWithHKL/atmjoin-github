import { z } from "zod";
import {
  Branch,
  IntakeStatus,
  Role,
  type ApplicationStatus,
  type ResultOutcome,
  type Stage,
  type Track,
} from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { requireRole } from "@/lib/auth/authz";
import { malaysiaToday, toDateOnly } from "@/lib/clock";
import { MAX_ACTIVE_APPLICATIONS } from "@/lib/config";
import { prisma } from "@/lib/db";
import { APPLICATION_CAP_KEY } from "@/lib/settings";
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
    ...(filters.q ? { email: { contains: filters.q, mode: "insensitive" } } : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      ...pageWindow(filters.page),
      select: { id: true, email: true, branch: true, active: true, createdAt: true },
    }),
    prisma.user.count({ where }),
  ]);
  // The branch is guaranteed for recruiters by a database CHECK constraint.
  const items = rows.map((row) => ({ ...row, branch: row.branch as Branch }));
  return buildPage(items, total, filters.page);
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
    intakesByStatus: { DRAFT: 0, PUBLISHED: 0, COMPLETED: 0 },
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
  action: z.string().trim().max(80).optional().catch(undefined),
  entityType: z.string().trim().max(40).optional().catch(undefined),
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
  action: string;
  entityType: string;
  entityId: string;
  /** Field names only, never values. */
  changedFields: string[];
  remark: string | null;
}

/** Newest first. Read-only: the table itself rejects UPDATE and DELETE. */
export async function listAuditLog(rawFilters: unknown): Promise<Page<AuditRow>> {
  await requireRole("super_admin");
  const filters = auditFilterSchema.parse(rawFilters ?? {});

  const where: Prisma.AuditLogWhereInput = {
    ...(filters.action ? { action: { startsWith: filters.action } } : {}),
    ...(filters.entityType ? { entityType: filters.entityType } : {}),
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
      include: { actor: { select: { email: true } } },
    }),
    prisma.auditLog.count({ where }),
  ]);
  const items = rows.map((row) => ({
    id: row.id,
    at: row.at,
    actorRole: row.actorRole,
    actorEmail: row.actor?.email ?? null,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    changedFields: row.changedFields,
    remark: row.remark,
  }));
  return buildPage(items, total, filters.page);
}

// ---- Settings -------------------------------------------------------------

export interface AdminSettings {
  applicationCap: number;
  /** True while no super admin has set one, so the built-in default applies. */
  applicationCapIsDefault: boolean;
}

export async function getAdminSettings(): Promise<AdminSettings> {
  await requireRole("super_admin");
  const row = await prisma.systemSetting.findUnique({
    where: { key: APPLICATION_CAP_KEY },
    select: { intValue: true },
  });
  return {
    applicationCap: row?.intValue ?? MAX_ACTIVE_APPLICATIONS,
    applicationCapIsDefault: row === null,
  };
}

// ---- Application lookup -----------------------------------------------------

// Application codes are system generated, e.g. APP-ARMY-2026-0009
const applicationCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^APP-[A-Z_]+-\d{4}-\d{4,}$/);

export interface ApplicationLookup {
  code: string;
  branch: Branch;
  intakeTitle: string;
  status: ApplicationStatus;
  currentStage: Stage;
  /** As submitted with the application. */
  applicantName: string;
  icNumber: string;
  medical: {
    outcome: ResultOutcome;
    heightCm: number | null;
    weightKg: number | null;
    fitForService: boolean | null;
    doctorNote: string | null;
  } | null;
}

export type ApplicationLookupResult =
  | { state: "empty" }
  | { state: "invalid" }
  | { state: "not_found" }
  | { state: "found"; application: ApplicationLookup };

/**
 * One application by its code, with the IC number and Medical result shown directly (owner's
 * decision 2026-11-30: no audited reveal). Only for a single code typed by a super admin; these
 * values never appear in any list.
 */
export async function lookUpApplication(rawCode: unknown): Promise<ApplicationLookupResult> {
  await requireRole("super_admin");
  if (rawCode === undefined || rawCode === "") return { state: "empty" };
  const code = applicationCodeSchema.safeParse(rawCode);
  if (!code.success) return { state: "invalid" };

  const row = await prisma.application.findUnique({
    where: { code: code.data },
    select: {
      code: true,
      status: true,
      currentStage: true,
      fullNameAtApply: true,
      icNumberAtApply: true,
      intake: { select: { title: true, branch: true } },
      results: {
        where: { stage: "MEDICAL" },
        select: {
          outcome: true,
          heightCm: true,
          weightKg: true,
          fitForService: true,
          doctorNote: true,
        },
      },
    },
  });
  if (!row) return { state: "not_found" };
  const medical = row.results[0];
  return {
    state: "found",
    application: {
      code: row.code,
      branch: row.intake.branch,
      intakeTitle: row.intake.title,
      status: row.status,
      currentStage: row.currentStage,
      applicantName: row.fullNameAtApply,
      icNumber: row.icNumberAtApply,
      medical: medical
        ? {
            outcome: medical.outcome,
            heightCm: medical.heightCm,
            weightKg: medical.weightKg ? medical.weightKg.toNumber() : null,
            fitForService: medical.fitForService,
            doctorNote: medical.doctorNote,
          }
        : null,
    },
  };
}
