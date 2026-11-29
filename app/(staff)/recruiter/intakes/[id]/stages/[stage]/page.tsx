import type { Metadata } from "next";
import { Suspense } from "react";
import { StageWorklist } from "@/components/recruiter/StageWorklist";

export const metadata: Metadata = { title: "Stage results | ATM Join Recruiter" };

export default function RecruiterStageWorklistPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; stage: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <StageWorklist params={params} searchParams={searchParams} />
    </Suspense>
  );
}
