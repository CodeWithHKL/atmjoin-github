"use server";

import { z } from "zod";
import { AuthorizationError, requireUser } from "@/lib/auth/authz";
import { prisma } from "@/lib/db";

export type NotificationResult = { ok: true; updated: number } | { ok: false; error: "invalid" | "forbidden" };

const idSchema = z.string().min(1).max(64);

/** Marks one of the signed-in user's own notifications as read. Others' ids simply match nothing. */
export async function markNotificationRead(notificationId: unknown): Promise<NotificationResult> {
  try {
    const user = await requireUser();
    const parsed = idSchema.safeParse(notificationId);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const result = await prisma.notification.updateMany({
      where: { id: parsed.data, userId: user.id, readAt: null },
      data: { readAt: new Date() },
    });
    return { ok: true, updated: result.count };
  } catch (error) {
    if (error instanceof AuthorizationError) return { ok: false, error: "forbidden" };
    throw error;
  }
}

export async function markAllNotificationsRead(): Promise<NotificationResult> {
  try {
    const user = await requireUser();
    const result = await prisma.notification.updateMany({
      where: { userId: user.id, readAt: null },
      data: { readAt: new Date() },
    });
    return { ok: true, updated: result.count };
  } catch (error) {
    if (error instanceof AuthorizationError) return { ok: false, error: "forbidden" };
    throw error;
  }
}
