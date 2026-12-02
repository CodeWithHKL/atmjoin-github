import type { Metadata } from "next";
import Link from "next/link";
import { Newspaper, Gift } from "lucide-react";
import { NeedHelp } from "@/components/site/NeedHelp";
import { PeopleStories } from "@/components/site/PeopleStories";
import { CareerDoors } from "@/components/careers/CareerDoors";
import type { Door } from "@/components/careers/CareerDoors";
import { ApplyStrip } from "@/components/eligibility/ApplyStrip";
import { BenefitHighlights } from "@/components/life/BenefitHighlights";
import { ServiceLife } from "@/components/life/ServiceLife";
import { SectionBackdrop } from "@/components/site/SectionBackdrop";
import { RevealHeading } from "@/components/site/RevealHeading";

export const metadata: Metadata = { title: "Life in ATM | ATM Join" };

const DOORS: Door[] = [
  {
    title: "Benefits",
    text: "What you and your family receive while you serve.",
    href: "/life-in-atm/benefits",
    icon: Gift,
  },
  {
    title: "People stories",
    text: "Hear from people who serve in the ATM.",
    href: "/life-in-atm/stories",
    icon: Newspaper,
  },
];

export default function LifeInAtmPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-(--band-edge) bg-(--band) px-6 py-16 text-(--on-dark) sm:px-8 sm:py-20 lg:px-12">
        <SectionBackdrop src="/bands/life.jpg" focus="50% 40%" tone="band" />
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
                Life in ATM
              </li>
            </ol>
          </nav>
          <RevealHeading
            as="h1"
            className="mt-6 font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl"
            text="Life in ATM"
          />
          <p className="mt-4 max-w-2xl text-base text-(--on-dark)/80 sm:text-lg">
            More than a job. See what you receive, what service feels like, and hear from the people
            who live it.
          </p>
        </div>
      </section>

      <CareerDoors doors={DOORS} />
      <BenefitHighlights />
      <ServiceLife />
      <PeopleStories />
      <ApplyStrip />
      <NeedHelp />
    </>
  );
}
