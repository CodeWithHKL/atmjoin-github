import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { requireApplicant, requireRecruiter } from "@/lib/auth/authz";
import { prisma } from "@/lib/db";
import { buildPage, pageParamSchema, pageWindow, type Page } from "@/lib/pagination";

const filterSchema = z.object({ page: pageParamSchema });

export interface AnnouncementRow {
  id: string;
  intakeTitle: string;
  title: string;
  body: string;
  createdAt: Date;
}

const select = {
  id: true,
  title: true,
  body: true,
  createdAt: true,
  intake: { select: { title: true } },
} satisfies Prisma.AnnouncementSelect;

const pointerSchema = z.object({ announcementId: z.string() });

export function announcementIdOf(params: unknown): string | null {
  const pointer = pointerSchema.safeParse(params);
  return pointer.success ? pointer.data.announcementId : null;
}

function toRow(row: { id: string; title: string; body: string; createdAt: Date; intake: { title: string } }): AnnouncementRow {
  return { id: row.id, intakeTitle: row.intake.title, title: row.title, body: row.body, createdAt: row.createdAt };
}

/** Announcements of one intake of the recruiter's own branch. */
export async function listIntakeAnnouncements(intakeId: string, rawFilters: unknown): Promise<Page<AnnouncementRow> | null> {
  const recruiter = await requireRecruiter();
  const filters = filterSchema.parse(rawFilters ?? {});
  const intake = await prisma.intake.findFirst({ where: { id: intakeId, branch: recruiter.branch }, select: { id: true } });
  if (!intake) return null;

  const where: Prisma.AnnouncementWhereInput = { intakeId: intake.id };
  const [rows, total] = await Promise.all([
    prisma.announcement.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], ...pageWindow(filters.page), select }),
    prisma.announcement.count({ where }),
  ]);
  return buildPage(rows.map(toRow), total, filters.page);
}

/** Announcements the user may read: those of intakes where they are in progress or selected. */
export function announcementAudience(userId: string): Prisma.AnnouncementWhereInput {
  return {
    intake: { applications: { some: { applicant: { userId }, status: { in: ["IN_PROGRESS", "SELECTED"] } } } },
  };
}

export interface MyAnnouncementRow extends AnnouncementRow {
  /** Null when read, or when the applicant applied after it was posted. */
  unreadNotificationId: string | null;
}

/**
 * Announcements for intakes the applicant is still active in. Same audience rule as the
 * notification: rejected and withdrawn applicants no longer see new announcements.
 */
export async function listMyAnnouncements(rawFilters: unknown): Promise<Page<MyAnnouncementRow>> {
  const applicant = await requireApplicant();
  const filters = filterSchema.parse(rawFilters ?? {});
  if (!applicant.profileId) return buildPage([], 0, filters.page);

  const where = announcementAudience(applicant.id);
  const [rows, total] = await Promise.all([
    prisma.announcement.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], ...pageWindow(filters.page), select }),
    prisma.announcement.count({ where }),
  ]);
  const unread = await prisma.notification.findMany({
    where: {
      userId: applicant.id,
      kind: "announcement.posted",
      readAt: null,
      OR: rows.map((row) => ({ params: { path: ["announcementId"], equals: row.id } })),
    },
    select: { id: true, params: true },
  });
  const unreadByAnnouncement = new Map(unread.map((row) => [announcementIdOf(row.params), row.id]));
  const items = rows.map((row) => ({ ...toRow(row), unreadNotificationId: unreadByAnnouncement.get(row.id) ?? null }));
  return buildPage(items, total, filters.page);
}
