import type { Metadata } from "next";
import { Suspense } from "react";
import { IntakeDetailPage } from "@/components/recruiter/IntakeDetailPage";

export const metadata: Metadata = { title: "Intake | ATM Join Recruiter" };

export default function RecruiterIntakePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <IntakeDetailPage params={params} />
    </Suspense>
  );
}
