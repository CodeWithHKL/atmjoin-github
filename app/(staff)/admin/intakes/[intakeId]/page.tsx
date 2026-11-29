import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminIntakeContent } from "@/components/admin/AdminIntakeContent";

export const metadata: Metadata = { title: "Intake | ATM Join Admin" };

export default function AdminIntakePage({ params }: { params: Promise<{ intakeId: string }> }) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <AdminIntakeContent params={params} />
    </Suspense>
  );
}
