import type { Metadata } from "next";
import { Suspense } from "react";
import { NewIntakeContent } from "@/components/recruiter/NewIntakeContent";

export const metadata: Metadata = { title: "New intake | ATM Join recruiter" };

export default function NewIntakePage() {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <NewIntakeContent />
    </Suspense>
  );
}
