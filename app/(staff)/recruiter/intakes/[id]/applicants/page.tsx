import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplicantsList } from "@/components/recruiter/ApplicantsList";

export const metadata: Metadata = { title: "Applicants | ATM Join Recruiter" };

export default function RecruiterApplicantsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <ApplicantsList params={params} searchParams={searchParams} />
    </Suspense>
  );
}
