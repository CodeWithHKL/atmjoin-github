import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FindYourFit } from "@/components/site/FindYourFit";
import { IntakeResults } from "@/components/careers/IntakeResults";
import { RevealHeading } from "@/components/site/RevealHeading";

export const metadata: Metadata = { title: "Intakes | ATM Join" };

export default function IntakesPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  return (
    <>
      <section className="border-b border-(--band-edge) bg-(--band) px-6 py-16 text-(--on-dark) sm:px-8 sm:py-20 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <nav aria-label="Breadcrumb" className="text-sm text-(--on-dark)/70">
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/" className="nd-sub hover:text-(--on-dark)">
                  Home
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link href="/careers" className="nd-sub hover:text-(--on-dark)">
                  Careers
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-(--on-dark)">
                Intakes
              </li>
            </ol>
          </nav>
          <RevealHeading
            as="h1"
            className="mt-6 font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl"
            text="Intakes"
          />
          <p className="mt-4 max-w-2xl text-base text-(--on-dark)/80 sm:text-lg">
            Every recruitment drive that is open or opening soon. Filter by branch, track or status
            to find yours.
          </p>
        </div>
      </section>

      <Suspense fallback={<div className="min-h-96" aria-busy="true" />}>
        <IntakeResults searchParams={searchParams} />
      </Suspense>

      <FindYourFit />
    </>
  );
}
