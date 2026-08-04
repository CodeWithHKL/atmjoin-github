"use server";

import { writeAudit } from "@/lib/audit";
import { AuthorizationError, assertBranchScope, requireRecruiter } from "@/lib/auth/authz";
import { prisma } from "@/lib/db";
import { announcementSchema } from "@/lib/validation/admin";

export type AnnouncementResult =
  | { ok: true; announcementId: string; notified: number }
  | { ok: false; error: "invalid" | "forbidden" | "not_found" | "intake_not_published" };

/** Applicants who are still in the running (or hold a place) are told; rejected and withdrawn are not. */
const RECIPIENT_STATUSES = ["IN_PROGRESS", "WAITLISTED", "SELECTED"] as const;

export async function postAnnouncement(input: unknown): Promise<AnnouncementResult> {
  try {
    const recruiter = await requireRecruiter();
    const parsed = announcementSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { intakeId, title, body } = parsed.data;

    const intake = await prisma.intake.findUnique({ where: { id: intakeId }, select: { branch: true, status: true } });
    if (!intake) return { ok: false, error: "not_found" };
    assertBranchScope(recruiter, intake.branch);
    if (intake.status === "DRAFT") return { ok: false, error: "intake_not_published" };

    return await prisma.$transaction(async (tx): Promise<AnnouncementResult> => {
      const announcement = await tx.announcement.create({
        data: { intakeId, authorId: recruiter.id, title, body },
        select: { id: true },
      });
      const recipients = await tx.application.findMany({
        where: { intakeId, status: { in: [...RECIPIENT_STATUSES] } },
        select: { applicant: { select: { userId: true } } },
      });
      // The notification carries only a pointer; the text is read from the announcement.
      await tx.notification.createMany({
        data: recipients.map((row) => ({
          userId: row.applicant.userId,
          kind: "announcement.posted",
          params: { announcementId: announcement.id },
        })),
      });
      await writeAudit(tx, {
        actorId: recruiter.id,
        actorRole: "recruiter",
        action: "announcement.post",
        entityType: "Announcement",
        entityId: announcement.id,
        changedFields: ["title", "body"],
      });
      return { ok: true, announcementId: announcement.id, notified: recipients.length };
    });
  } catch (error) {
    if (error instanceof AuthorizationError) return { ok: false, error: "forbidden" };
    throw error;
  }
}
