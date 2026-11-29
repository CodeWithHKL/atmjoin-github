import type { Metadata } from "next";
import { Suspense } from "react";
import { RecruiterDetailContent } from "@/components/admin/RecruiterDetailContent";

export const metadata: Metadata = { title: "Recruiter | ATM Join Admin" };

export default function AdminRecruiterPage({ params }: { params: Promise<{ userId: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <RecruiterDetailContent params={params} />
    </Suspense>
  );
}
