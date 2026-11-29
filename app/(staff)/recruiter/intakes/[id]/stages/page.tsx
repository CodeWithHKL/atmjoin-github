import type { Metadata } from "next";
import { Suspense } from "react";
import { StagesOverview } from "@/components/recruiter/StagesOverview";

export const metadata: Metadata = { title: "Stages | ATM Join Recruiter" };

export default function RecruiterStagesPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <StagesOverview params={params} />
    </Suspense>
  );
}
