import type { Metadata } from "next";
import { Suspense } from "react";
import { IntakeDetailContent } from "@/components/careers/IntakeDetailContent";

export const metadata: Metadata = { title: "Intake | ATM Join" };

export default function IntakeDetailPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <IntakeDetailContent params={params} />
    </Suspense>
  );
}
