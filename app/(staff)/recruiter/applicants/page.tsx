import type { Metadata } from "next";
import { Suspense } from "react";
import { BranchApplicantsContent } from "@/components/recruiter/BranchApplicantsContent";

export const metadata: Metadata = { title: "Applicants | ATM Join Recruiter" };

export default function RecruiterApplicantsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <BranchApplicantsContent searchParams={searchParams} />
    </Suspense>
  );
}
