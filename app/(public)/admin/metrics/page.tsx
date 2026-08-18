import type { Metadata } from "next";
import { Suspense } from "react";
import { MetricsContent } from "@/components/admin/MetricsContent";

export const metadata: Metadata = { title: "Metrics | ATM Join admin" };

export default function AdminMetricsContentPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <MetricsContent />
    </Suspense>
  );
}
