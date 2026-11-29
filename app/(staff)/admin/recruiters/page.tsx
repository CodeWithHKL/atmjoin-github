import type { Metadata } from "next";
import { Suspense } from "react";
import { RecruitersContent } from "@/components/admin/RecruitersContent";

export const metadata: Metadata = { title: "Recruiters | ATM Join Admin" };

export default function AdminRecruitersContentPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <RecruitersContent searchParams={searchParams} />
    </Suspense>
  );
}
