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

/**
 * Announcements for intakes the applicant is still active in. Same audience rule as the
 * notification: rejected and withdrawn applicants no longer see new announcements.
 */
export async function listMyAnnouncements(rawFilters: unknown): Promise<Page<AnnouncementRow>> {
  const applicant = await requireApplicant();
  const filters = filterSchema.parse(rawFilters ?? {});
  if (!applicant.profileId) return buildPage([], 0, filters.page);

  const where: Prisma.AnnouncementWhereInput = {
    intake: {
      applications: {
        some: { applicantId: applicant.profileId, status: { in: ["IN_PROGRESS", "WAITLISTED", "SELECTED"] } },
      },
    },
  };
  const [rows, total] = await Promise.all([
    prisma.announcement.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], ...pageWindow(filters.page), select }),
    prisma.announcement.count({ where }),
  ]);
  return buildPage(rows.map(toRow), total, filters.page);
}
