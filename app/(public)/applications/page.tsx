import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplicationsContent } from "@/components/applications/ApplicationsContent";

export const metadata: Metadata = { title: "My applications | ATM Join" };

export default function ApplicationsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <ApplicationsContent searchParams={searchParams} />
    </Suspense>
  );
}
