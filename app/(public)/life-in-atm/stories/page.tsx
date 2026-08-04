import type { Metadata } from "next";
import { Suspense } from "react";
import { StoriesContent } from "@/components/life/StoriesContent";

export const metadata: Metadata = { title: "People stories | ATM Join" };

export default function StoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <StoriesContent searchParams={searchParams} />
    </Suspense>
  );
}
