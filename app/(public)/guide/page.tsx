import type { Metadata } from "next";
import Link from "next/link";
import { NeedHelp } from "@/components/site/NeedHelp";
import { ApplyStrip } from "@/components/eligibility/ApplyStrip";
import { GuideDoors } from "@/components/guide/GuideDoors";
import { JourneySteps } from "@/components/guide/JourneySteps";
import { QuickAnswers } from "@/components/guide/QuickAnswers";
import { SectionBackdrop } from "@/components/site/SectionBackdrop";
import { RevealHeading } from "@/components/site/RevealHeading";

export const metadata: Metadata = { title: "Guide | ATM Join" };

export default function GuidePage() {
  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-(--band-edge) bg-(--band) px-6 py-16 text-(--on-dark) sm:px-8 sm:py-20 lg:px-12">
        <SectionBackdrop src="/bands/guide.jpg" focus="50% 40%" tone="band" />
        <div className="mx-auto max-w-7xl">
          <nav aria-label="Breadcrumb" className="text-sm text-(--on-dark)/70">
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/" className="nd-sub hover:text-(--on-dark)">
                  Home
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-(--on-dark)">
                Guide
              </li>
            </ol>
          </nav>
          <RevealHeading
            as="h1"
            className="mt-6 font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl"
            text="Guide"
          />
          <p className="mt-4 max-w-2xl text-base text-(--on-dark)/80 sm:text-lg">
            Everything you need to apply, from your first click to your result.
          </p>
        </div>
      </section>

      <JourneySteps />
      <GuideDoors />
      <QuickAnswers />
      <NeedHelp />
      <ApplyStrip />
    </>
  );
}
