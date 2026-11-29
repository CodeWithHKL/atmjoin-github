import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminIntakesContent } from "@/components/admin/AdminIntakesContent";

export const metadata: Metadata = { title: "Intakes | ATM Join Admin" };

export default function AdminIntakesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <AdminIntakesContent searchParams={searchParams} />
    </Suspense>
  );
}
