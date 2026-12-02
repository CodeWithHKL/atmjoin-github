import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import { NeedHelp } from "@/components/site/NeedHelp";
import { ApplyStrip } from "@/components/eligibility/ApplyStrip";
import { ApplySteps } from "@/components/guide/ApplySteps";
import { OutcomeCards } from "@/components/guide/OutcomeCards";
import { QuickAnswers } from "@/components/guide/QuickAnswers";
import {
  NEXT_IF_NOT_SELECTED,
  OFFER_FAQS,
  OFFER_STEPS,
  WAITLIST_STEPS,
} from "@/components/guide/offersData";
import { RevealHeading } from "@/components/site/RevealHeading";

export const metadata: Metadata = { title: "Offers and waitlist | ATM Join" };

export default function OffersAndWaitlistPage() {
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
                Offers and waitlist
              </li>
            </ol>
          </nav>
          <RevealHeading
            as="h1"
            className="mt-6 font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl"
            text="Offers and waitlist"
          />
          <p className="mt-4 max-w-2xl text-base text-(--on-dark)/80 sm:text-lg">
            What happens when your application is complete, and what to do next.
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

      <OutcomeCards />

      <ApplySteps
        id="offer"
        title="If you receive an offer"
        intro="Four things to do once your offer arrives."
        steps={OFFER_STEPS}
      />
      <ApplySteps
        id="waitlist"
        title="If you are on the waitlist"
        intro="What to expect while you wait."
        steps={WAITLIST_STEPS}
        tone="plain"
      />

      <section
        id="not-selected"
        className="scroll-mt-24 border-t border-(--line) bg-(--sub) px-6 py-16 sm:px-8 lg:px-12 lg:py-20"
      >
        <div className="mx-auto max-w-4xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            If you are not selected
          </h2>
          <p className="mt-4 max-w-2xl text-base text-(--muted) sm:text-lg">
            Not being offered a place this time is not the end. Look at other intakes, tracks or
            services that suit you. Whether and when you can apply again is to be confirmed by ATM.
          </p>
          <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold sm:text-base">
            {NEXT_IF_NOT_SELECTED.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  className="inline-flex items-center gap-1.5 underline decoration-(--muted) underline-offset-4 hover:decoration-(--fg)"
                >
                  {l.label}
                  <ArrowRight size={16} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-(--line) px-6 py-14 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-4xl">
          <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight sm:text-4xl">
            How you are told
          </h2>
          <p className="mt-3 max-w-2xl text-(--muted)">
            Your result appears under My applications, and you get a notification in the portal when
            it changes. The portal does not send email or text messages, so log in to check. If
            something looks wrong,{" "}
            <Link href="/guide/contact" className="nd-sub font-semibold text-(--fg)">
              contact us
            </Link>
            .
          </p>
        </div>
      </section>

      <QuickAnswers
        faqs={OFFER_FAQS}
        title="Common questions"
        intro="About offers and the waitlist."
      />
      <ApplyStrip />
      <NeedHelp />
    </>
  );
}
