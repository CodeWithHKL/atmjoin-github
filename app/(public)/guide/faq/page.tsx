import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import { ApplyStrip } from "@/components/eligibility/ApplyStrip";
import { FaqSearch } from "@/components/guide/FaqSearch";
import { FAQ_GROUPS } from "@/components/guide/faq";
import { RevealHeading } from "@/components/site/RevealHeading";

export const metadata: Metadata = { title: "FAQ | ATM Join" };

export default function FaqPage() {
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
                FAQ
              </li>
            </ol>
          </nav>
          <RevealHeading
            as="h1"
            className="mt-6 font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl"
            text="FAQ"
          />
          <p className="mt-4 max-w-2xl text-base text-(--on-dark)/80 sm:text-lg">
            Answers to the questions people ask most about joining the ATM.
          </p>
          <p className="mt-6 flex max-w-2xl items-start gap-3 border border-(--on-dark)/20 p-4 text-sm text-(--on-dark)/70">
            <Info size={18} className="mt-0.5 shrink-0" aria-hidden />
            <span>
              Draft wording. Answers marked &ldquo;To be confirmed by ATM&rdquo; will be filled in
              from approved information.
            </span>
          </p>
        </div>
      </section>

      <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
        <FaqSearch groups={FAQ_GROUPS} />
      </section>

      <section className="border-t border-(--line) bg-(--sub) px-6 py-14 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight sm:text-4xl">
              Still have a question?
            </h2>
            <p className="mt-1 text-(--muted)">
              Reach the right team, or read the{" "}
              <Link href="/guide/how-to-apply" className="nd-sub font-semibold text-(--fg)">
                step-by-step guide to applying
              </Link>
              .
            </p>
          </div>
          <Link
            href="/guide/contact"
            className="nd-btn-wipe nd-btn-solid inline-flex items-center gap-3 self-start font-(family-name:--font-rajdhani) sm:px-8"
          >
            <span>Contact us</span>
            <ArrowRight size={18} aria-hidden className="relative" />
          </Link>
        </div>
      </section>

      <ApplyStrip />
    </>
  );
}
