import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplyFormContent } from "@/components/apply/ApplyFormContent";

export const metadata: Metadata = { title: "Apply | ATM Join" };

export default function ApplyPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <ApplyFormContent params={params} />
    </Suspense>
  );
}
