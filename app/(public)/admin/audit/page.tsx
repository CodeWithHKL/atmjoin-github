import type { Metadata } from "next";
import { Suspense } from "react";
import { AuditContent } from "@/components/admin/AuditContent";

export const metadata: Metadata = { title: "Audit log | ATM Join admin" };

export default function AdminAuditContentPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <AuditContent searchParams={searchParams} />
    </Suspense>
  );
}
