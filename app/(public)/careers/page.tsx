import type { Metadata } from "next";
import Link from "next/link";
import { BranchCards } from "@/components/site/BranchCards";
import { TrackCards } from "@/components/site/TrackCards";
import { IntakeCards } from "@/components/site/IntakeCards";
import { ProcessStepper } from "@/components/site/ProcessStepper";
import { FindYourFit } from "@/components/site/FindYourFit";
import { CareerDoors } from "@/components/careers/CareerDoors";
import { CareerFields } from "@/components/careers/CareerFields";
import { SectionBackdrop } from "@/components/site/SectionBackdrop";
import { RevealHeading } from "@/components/site/RevealHeading";

export const metadata: Metadata = { title: "Careers | ATM Join" };

export default function CareersPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-(--band-edge) bg-(--band) px-6 py-16 text-(--on-dark) sm:px-8 sm:py-20 lg:px-12">
        <SectionBackdrop src="/bands/careers.jpg" focus="50% 35%" tone="band" />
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
                Careers
              </li>
            </ol>
          </nav>
          <RevealHeading
            as="h1"
            className="mt-6 font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl"
            text="Careers"
          />
          <p className="mt-4 max-w-2xl text-base text-(--on-dark)/80 sm:text-lg">
            From the field to the flight line, the ATM has a place for your skills. See where you
            could fit and how to get started.
          </p>
        </div>
      </section>

      <CareerDoors />
      <TrackCards />
      <IntakeCards />
      <CareerFields />
      <BranchCards divided />
      <ProcessStepper />
      <FindYourFit />
    </>
  );
}
