import type { Metadata } from "next";
import { Suspense } from "react";
import { RevealContent } from "@/components/admin/RevealContent";

export const metadata: Metadata = { title: "Sensitive data | ATM Join admin" };

export default function AdminRevealContentPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <RevealContent />
    </Suspense>
  );
}
