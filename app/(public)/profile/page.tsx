import type { Metadata } from "next";
import { Suspense } from "react";
import { ProfileContent } from "@/components/profile/ProfileContent";

export const metadata: Metadata = { title: "Your profile | ATM Join" };

export default function ProfilePage() {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <ProfileContent />
    </Suspense>
  );
}
