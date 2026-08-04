import type { Metadata } from "next";
import { LandingSections } from "@/components/site/LandingSections";

export const metadata: Metadata = { title: "ATM Join" };

export default function SiteNavbarPage() {
  return (
    <>
      <LandingSections />
    </>
  );
}
