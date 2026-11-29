import type { Metadata } from "next";
import { Suspense } from "react";
import { BranchAnalyticsContent } from "@/components/recruiter/BranchAnalyticsContent";

export const metadata: Metadata = { title: "Analytics | ATM Join Recruiter" };

export default function RecruiterAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <BranchAnalyticsContent searchParams={searchParams} />
    </Suspense>
  );
}
