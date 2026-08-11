import type { Metadata } from "next";
import { Suspense } from "react";
import { NotificationsContent } from "@/components/notifications/NotificationsContent";

export const metadata: Metadata = { title: "Notifications | ATM Join" };

export default function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <NotificationsContent searchParams={searchParams} />
    </Suspense>
  );
}
