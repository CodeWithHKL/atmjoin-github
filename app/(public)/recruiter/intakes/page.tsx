import type { Metadata } from "next";
import { Suspense } from "react";
import { IntakesContent } from "@/components/recruiter/IntakesContent";

export const metadata: Metadata = { title: "Intakes | ATM Join recruiter" };

export default function RecruiterIntakesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <IntakesContent searchParams={searchParams} />
    </Suspense>
  );
}
