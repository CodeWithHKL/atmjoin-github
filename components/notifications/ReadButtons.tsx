"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { markAllNotificationsRead, markNotificationRead } from "@/app/actions/notification";
import { messages } from "@/lib/messages/en";

const text = messages.notifications;

export function MarkReadButton({ notificationId }: { notificationId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await markNotificationRead(notificationId);
          router.refresh();
        })
      }
      className="nd-sub text-sm font-semibold disabled:opacity-50"
    >
      {text.markRead}
    </button>
  );
}

export function MarkAllReadButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await markAllNotificationsRead();
          router.refresh();
        })
      }
      className="nd-btn-wipe font-(family-name:--font-rajdhani) disabled:opacity-60"
    >
      <span>{text.markAllRead}</span>
    </button>
  );
}
