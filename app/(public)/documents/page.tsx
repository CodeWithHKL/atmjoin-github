import type { Metadata } from "next";
import { Suspense } from "react";
import { DocumentsContent } from "@/components/documents/DocumentsContent";

export const metadata: Metadata = { title: "Your documents | ATM Join" };

export default function DocumentsPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <DocumentsContent />
    </Suspense>
  );
}
