import type { Metadata } from "next";
import { Suspense } from "react";
import { SettingsContent } from "@/components/admin/SettingsContent";

export const metadata: Metadata = { title: "Settings | ATM Join admin" };

export default function AdminSettingsContentPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <SettingsContent />
    </Suspense>
  );
}
