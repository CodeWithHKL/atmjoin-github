import type { Metadata } from "next";
import { Suspense } from "react";
import { LookupContent } from "@/components/admin/LookupContent";

export const metadata: Metadata = { title: "Look up an application | ATM Join admin" };

export default function AdminLookupPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <LookupContent searchParams={searchParams} />
    </Suspense>
  );
}
