import type { Metadata } from "next";
import { Suspense } from "react";
import { MetricsContent } from "@/components/admin/MetricsContent";

export const metadata: Metadata = { title: "Metrics | ATM Join Admin" };

export default function AdminMetricsContentPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <MetricsContent searchParams={searchParams} />
    </Suspense>
  );
}
