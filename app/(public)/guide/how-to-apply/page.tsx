import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import { DocumentsChecklist } from "@/components/eligibility/DocumentsChecklist";
import { RequirementGroup } from "@/components/eligibility/RequirementGroup";
import { ApplySteps } from "@/components/guide/ApplySteps";
import { BeforeYouStart } from "@/components/guide/BeforeYouStart";
import { TIPS } from "@/components/guide/applyData";
import { RevealHeading } from "@/components/site/RevealHeading";

export const metadata: Metadata = { title: "How to apply | ATM Join" };

export default function HowToApplyPage() {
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
                How to apply
              </li>
            </ol>
          </nav>
          <RevealHeading
            as="h1"
            className="mt-6 font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl"
            text="How to apply"
          />
          <p className="mt-4 max-w-2xl text-base text-(--on-dark)/80 sm:text-lg">
            Six steps from choosing an intake to following your progress.
          </p>
          <p className="mt-6 flex max-w-2xl items-start gap-3 border border-(--on-dark)/20 p-4 text-sm text-(--on-dark)/70">
            <Info size={18} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              Draft wording. Details marked &ldquo;To be confirmed by ATM&rdquo; will be filled in
              from the approved application process.
            </span>
          </p>
        </div>
      </section>

      <BeforeYouStart />
      <ApplySteps />
      <DocumentsChecklist id="documents" hideGeneralLink />

      <section className="border-t border-(--line) px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="mx-auto max-w-4xl space-y-12">
          <div>
            <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl">
              After you submit
            </h2>
            <p className="mt-4 max-w-2xl text-(--muted) sm:text-lg">
              You will be notified in the portal as your application moves forward. It goes through
              five stages, in the same order, and ends with an offer, a place on the waitlist, or
              not being selected.
            </p>
            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold sm:text-base">
              <Link
                href="/guide/five-stages"
                className="inline-flex items-center gap-1.5 underline decoration-(--muted) underline-offset-4 hover:decoration-(--fg)"
              >
                Read the five stages
                <ArrowRight size={16} aria-hidden />
              </Link>
              <Link
                href="/guide/offers-and-waitlist"
                className="inline-flex items-center gap-1.5 underline decoration-(--muted) underline-offset-4 hover:decoration-(--fg)"
              >
                Offers and waitlist
                <ArrowRight size={16} aria-hidden />
              </Link>
            </div>
          </div>

          <RequirementGroup group={TIPS} variant="advice" />
        </div>
      </section>

      <section className="border-t border-(--line) bg-(--sub) px-6 py-14 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight sm:text-4xl">
              Ready to start?
            </h2>
            <p className="mt-1 text-(--muted)">
              Questions first? Read the{" "}
              <Link href="/guide/faq" className="nd-sub font-semibold text-(--fg)">
                FAQ
              </Link>{" "}
              or{" "}
              <Link href="/guide/contact" className="nd-sub font-semibold text-(--fg)">
                contact us
              </Link>
              .
            </p>
          </div>
          <Link
            href="/careers/intakes"
            className="nd-btn-wipe nd-btn-solid inline-flex items-center gap-3 self-start font-(family-name:--font-rajdhani) sm:px-8"
          >
            <span>View open intakes</span>
            <ArrowRight size={18} aria-hidden className="relative" />
          </Link>
        </div>
      </section>
    </>
  );
}
