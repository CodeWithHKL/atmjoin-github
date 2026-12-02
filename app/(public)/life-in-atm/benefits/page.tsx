import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import { NeedHelp } from "@/components/site/NeedHelp";
import { ApplyStrip } from "@/components/eligibility/ApplyStrip";
import { BenefitGroup } from "@/components/life/BenefitGroup";
import { BenefitsNav } from "@/components/life/BenefitsNav";
import { PayScale } from "@/components/life/PayScale";
import { BENEFIT_GROUPS } from "@/components/life/data";
import { RevealHeading } from "@/components/site/RevealHeading";

export const metadata: Metadata = { title: "Benefits | ATM Join" };

export default function BenefitsPage() {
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
                <Link href="/life-in-atm" className="nd-sub hover:text-(--on-dark)">
                  Life in ATM
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-(--on-dark)">
                Benefits
              </li>
            </ol>
          </nav>
          <RevealHeading
            as="h1"
            className="mt-6 font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl"
            text="Benefits"
          />
          <p className="mt-4 max-w-2xl text-base text-(--on-dark)/80 sm:text-lg">
            What you and your family receive while you serve, and after. Pay, housing, healthcare,
            education and more.
          </p>
        </div>
      </section>

      <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[16rem_1fr] lg:gap-16">
          <BenefitsNav />
          <div className="min-w-0">
            <p className="mb-8 flex items-start gap-3 border border-(--line) bg-(--sub) p-4 text-sm text-(--muted)">
              <Info size={18} className="mt-0.5 shrink-0" aria-hidden />
              <span>
                Draft wording. Amounts and terms marked &ldquo;To be confirmed by ATM&rdquo; will be
                filled in from the approved benefits information.
              </span>
            </p>

            {BENEFIT_GROUPS.map((g) => (
              <BenefitGroup key={g.id} group={g}>
                {g.id === "pay" && <PayScale />}
              </BenefitGroup>
            ))}

            <section className="border-t border-(--line) py-8">
              <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
                Do benefits differ?
              </h2>
              <p className="mt-3 max-w-xl text-(--muted)">
                Some benefits depend on your track, rank and service. Where a benefit applies to one
                track only, it is marked on its row.
              </p>
              <Link
                href="/careers/tracks"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-(--muted) underline-offset-4 transition-colors hover:decoration-(--fg) sm:text-base"
              >
                See the three tracks
                <ArrowRight size={16} aria-hidden />
              </Link>
            </section>

            <section className="border-t border-(--line) py-8">
              <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
                Hear it from people who serve
              </h2>
              <p className="mt-3 max-w-xl text-(--muted)">
                See what a career in the ATM looks like in their words.
              </p>
              <Link
                href="/life-in-atm/stories"
                className="nd-btn-wipe mt-5 inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-8"
              >
                <span>Read people stories</span>
                <ArrowRight size={18} aria-hidden className="relative" />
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
