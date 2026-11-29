import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import {
  ACCESSIBILITY_LAST_UPDATED,
  ACCESSIBILITY_SECTIONS,
} from "@/components/legal/accessibilityData";

export const metadata: Metadata = { title: "Accessibility | ATM Join" };

export default function AccessibilityPage() {
  return (
    <LegalPage
      title="Accessibility"
      intro="How well this site works for everyone, what we know still needs fixing, and how to tell us about a problem."
      lastUpdated={ACCESSIBILITY_LAST_UPDATED}
      sections={ACCESSIBILITY_SECTIONS}
    />
  );
}
