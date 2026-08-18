import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplicantDocuments } from "@/components/recruiter/ApplicantDocuments";

export const metadata: Metadata = { title: "Applicant documents | ATM Join recruiter" };

export default function RecruiterApplicantPage({
  params,
}: {
  params: Promise<{ id: string; applicationId: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <ApplicantDocuments params={params} />
    </Suspense>
  );
}
