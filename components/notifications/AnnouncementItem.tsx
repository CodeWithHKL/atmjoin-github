"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { markNotificationRead } from "@/app/actions/notification";
import { messages } from "@/lib/messages/en";

const text = messages.notifications;

// Opening the item marks it as read. The list is not refreshed, so the message stays visible under "Unread".
export function AnnouncementItem({
  title,
  intakeTitle,
  body,
  when,
  unreadNotificationId,
}: {
  title: string;
  intakeTitle: string;
  body: string;
  when: string;
  unreadNotificationId: string | null;
}) {
  const [opened, setOpened] = useState(false);
  const unread = unreadNotificationId !== null && !opened;
  return (
    <details
      className="group min-w-0 flex-1"
      onToggle={(event) => {
        if (!event.currentTarget.open || opened) return;
        setOpened(true);
        // A failure is harmless: the message shows as new on the next visit
        if (unreadNotificationId) void markNotificationRead(unreadNotificationId).catch(() => undefined);
      }}
    >
      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className={`block wrap-anywhere ${unread ? "font-semibold" : ""}`}>
            {unread && (
              <span className="mr-2 bg-(--accent) px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-(--on-accent)">
                {text.unreadBadge}
              </span>
            )}
            {text.announcementHeading(title)}
          </span>
          <span className="mt-1 block text-sm text-(--muted)">
            {intakeTitle} · {when}
          </span>
        </span>
        <ChevronDown
          aria-hidden="true"
          className="mt-0.5 size-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <p className="mt-3 border-l-2 border-(--accent) pl-4 whitespace-pre-line wrap-anywhere">
        {body}
      </p>
    </details>
  );
}
