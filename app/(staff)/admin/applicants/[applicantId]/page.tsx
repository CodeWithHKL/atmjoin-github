import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminApplicantContent } from "@/components/admin/AdminApplicantContent";

export const metadata: Metadata = { title: "Applicant | ATM Join Admin" };

export default function AdminApplicantPage({ params }: { params: Promise<{ applicantId: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <AdminApplicantContent params={params} />
    </Suspense>
  );
}
