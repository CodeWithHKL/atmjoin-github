import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { PRIVACY_LAST_UPDATED, PRIVACY_SECTIONS } from "@/components/legal/privacyData";

export const metadata: Metadata = { title: "Privacy policy | ATM Join" };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      intro="What this portal collects about you, why, who can see it, and the choices you have."
      lastUpdated={PRIVACY_LAST_UPDATED}
      sections={PRIVACY_SECTIONS}
    />
  );
}
