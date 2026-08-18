import type { Metadata } from "next";
import { Suspense } from "react";
import { AnnouncementsPanel } from "@/components/recruiter/AnnouncementsPanel";

export const metadata: Metadata = { title: "Announcements | ATM Join recruiter" };

export default function RecruiterAnnouncementsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <AnnouncementsPanel params={params} searchParams={searchParams} />
    </Suspense>
  );
}
