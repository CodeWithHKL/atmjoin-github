import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { requireUser } from "@/lib/auth/authz";
import { prisma } from "@/lib/db";
import { buildPage, pageParamSchema, pageWindow, type Page } from "@/lib/pagination";
import { announcementAudience, announcementIdOf } from "@/lib/queries/announcements";

const filterSchema = z.object({
  unreadOnly: z.preprocess((value) => value === true || value === "true", z.boolean()),
  page: pageParamSchema,
});

export interface NotificationRow {
  id: string;
  /** Key into the central message catalogue (added with the UI). */
  kind: string;
  params: unknown;
  createdAt: Date;
  read: boolean;
  /** Set only for announcements the user may still read. */
  announcement: { title: string; body: string; intakeTitle: string } | null;
}

/** The signed-in user's own notifications, newest first. */
export async function listMyNotifications(rawFilters: unknown): Promise<Page<NotificationRow>> {
  const user = await requireUser();
  const filters = filterSchema.parse(rawFilters ?? {});
  const where: Prisma.NotificationWhereInput = { userId: user.id, ...(filters.unreadOnly ? { readAt: null } : {}) };

  const [rows, total] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      ...pageWindow(filters.page),
    }),
    prisma.notification.count({ where }),
  ]);
  const announcementIds = rows
    .filter((row) => row.kind === "announcement.posted")
    .map((row) => announcementIdOf(row.params))
    .filter((id) => id !== null);
  const announcements = await prisma.announcement.findMany({
    where: { id: { in: announcementIds }, ...announcementAudience(user.id) },
    select: { id: true, title: true, body: true, intake: { select: { title: true } } },
  });
  const announcementById = new Map(
    announcements.map(({ id, title, body, intake }) => [id, { title, body, intakeTitle: intake.title }]),
  );
  const items = rows.map((row) => ({
    id: row.id,
    kind: row.kind,
    params: row.params,
    createdAt: row.createdAt,
    read: row.readAt !== null,
    announcement:
      row.kind === "announcement.posted" ? (announcementById.get(announcementIdOf(row.params) ?? "") ?? null) : null,
  }));
  return buildPage(items, total, filters.page);
}

export async function countMyUnreadNotifications(): Promise<number> {
  const user = await requireUser();
  return prisma.notification.count({ where: { userId: user.id, readAt: null } });
}
