import type { Metadata } from "next";
import { Suspense } from "react";
import { BranchApplicantContent } from "@/components/recruiter/BranchApplicantContent";

export const metadata: Metadata = { title: "Applicant | ATM Join recruiter" };

export default function RecruiterBranchApplicantPage({
  params,
}: {
  params: Promise<{ applicantId: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <BranchApplicantContent params={params} />
    </Suspense>
  );
}
