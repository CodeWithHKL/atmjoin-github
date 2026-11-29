import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminApplicantsContent } from "@/components/admin/AdminApplicantsContent";

export const metadata: Metadata = { title: "Applicants | ATM Join Admin" };

export default function AdminApplicantsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <AdminApplicantsContent searchParams={searchParams} />
    </Suspense>
  );
}
