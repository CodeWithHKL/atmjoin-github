import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import { NeedHelp } from "@/components/site/NeedHelp";
import { ApplyStrip } from "@/components/eligibility/ApplyStrip";
import { BenefitsNav } from "@/components/life/BenefitsNav";
import { StageSection } from "@/components/guide/StageSection";
import { StagesOverview } from "@/components/guide/StagesOverview";
import { STAGES } from "@/components/process/stages";
import { RevealHeading } from "@/components/site/RevealHeading";

export const metadata: Metadata = { title: "The five stages | ATM Join" };

const NAV_ITEMS = [
  ...STAGES.map((s) => ({ id: s.title.toLowerCase(), title: s.title })),
  { id: "after", title: "After the stages" },
];

export default function FiveStagesPage() {
  return (
    <>
      <section className="border-b border-(--band-edge) bg-(--band) px-6 py-16 text-(--on-dark) sm:px-8 sm:py-20 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <nav aria-label="Breadcrumb" className="text-sm text-(--on-dark)/70">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="nd-sub hover:text-(--on-dark)">
                  Home
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link href="/guide" className="nd-sub hover:text-(--on-dark)">
                  Guide
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-(--on-dark)">
                The five stages
              </li>
            </ol>
          </nav>
          <RevealHeading
            as="h1"
            className="mt-6 font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl"
            text="The five stages"
          />
          <p className="mt-4 max-w-2xl text-base text-(--on-dark)/80 sm:text-lg">
            Every application follows the same five stages, in the same order. See what happens in
            each one and how to prepare.
          </p>
          <p className="mt-6 flex max-w-2xl items-start gap-3 border border-(--on-dark)/20 p-4 text-sm text-(--on-dark)/70">
            <Info size={18} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              Draft wording. Details marked &ldquo;To be confirmed by ATM&rdquo; will be filled in
              from the approved selection process.
            </span>
          </p>
        </div>
      </section>

      <StagesOverview />

      <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[16rem_1fr] lg:gap-16">
          <BenefitsNav items={NAV_ITEMS} />
          <div className="min-w-0 space-y-2">
            {STAGES.map((s, i) => (
              <StageSection key={s.title} index={i} />
            ))}

            <section id="after" className="scroll-mt-28 border-t border-(--line) py-8">
              <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
                After the stages
              </h2>
              <p className="mt-3 max-w-xl text-(--muted)">
                When every stage is complete, the outcome is an offer, a place on the waitlist, or
                not being selected. You are told in your notifications and under My applications.
              </p>
              <Link
                href="/guide/offers-and-waitlist"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-(--muted) underline-offset-4 transition-colors hover:decoration-(--fg) sm:text-base"
              >
                Offers and waitlist
                <ArrowRight size={16} aria-hidden />
              </Link>
            </section>
          </div>
        </div>
      </section>

      <ApplyStrip />
      <NeedHelp />
    </>
  );
}
