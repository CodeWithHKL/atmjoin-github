import type { Metadata } from "next";
import { Suspense } from "react";
import { IntakeAnalyticsContent } from "@/components/recruiter/IntakeAnalyticsContent";

export const metadata: Metadata = { title: "Intake analytics | ATM Join recruiter" };

export default function RecruiterIntakeAnalyticsPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <IntakeAnalyticsContent params={params} />
    </Suspense>
  );
}
