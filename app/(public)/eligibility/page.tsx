import type { Metadata } from "next";
import Link from "next/link";
import { FindYourFit } from "@/components/site/FindYourFit";
import { ApplyStrip } from "@/components/eligibility/ApplyStrip";
import { EligibilityBasics } from "@/components/eligibility/EligibilityBasics";
import { EligibilityTracks } from "@/components/eligibility/EligibilityTracks";
import { FitnessBand } from "@/components/eligibility/FitnessBand";
import { DocumentsChecklist } from "@/components/eligibility/DocumentsChecklist";
import { SectionBackdrop } from "@/components/site/SectionBackdrop";
import { RevealHeading } from "@/components/site/RevealHeading";

export const metadata: Metadata = { title: "Eligibility | ATM Join" };

export default function EligibilityPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-(--band-edge) bg-(--band) px-6 py-16 text-(--on-dark) sm:px-8 sm:py-20 lg:px-12">
        <SectionBackdrop src="/bands/eligibility.jpg" focus="50% 55%" tone="band" />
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
                Eligibility
              </li>
            </ol>
          </nav>
          <RevealHeading
            as="h1"
            className="mt-6 font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl"
            text="Eligibility"
          />
          <p className="mt-4 max-w-2xl text-base text-(--on-dark)/80 sm:text-lg">
            Check that you meet the requirements before you apply. Start with the basics, then see
            what your track asks for.
          </p>
        </div>
      </section>

      <EligibilityBasics />
      <EligibilityTracks />
      <FitnessBand />
      <DocumentsChecklist />

      <ApplyStrip />

      <FindYourFit />
    </>
  );
}
