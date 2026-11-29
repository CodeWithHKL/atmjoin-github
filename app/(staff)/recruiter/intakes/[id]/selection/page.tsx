import type { Metadata } from "next";
import { Suspense } from "react";
import { SelectionPanel } from "@/components/recruiter/SelectionPanel";

export const metadata: Metadata = { title: "Final selection | ATM Join recruiter" };

export default function RecruiterSelectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <SelectionPanel params={params} searchParams={searchParams} />
    </Suspense>
  );
}
