import type { ReactNode } from "react";
import Link from "next/link";
import { RevealHeading } from "@/components/site/RevealHeading";
import { EligibilityNav } from "./EligibilityNav";

// Header band plus a two-column body (side navigation + content), shared by the Eligibility detail pages
export function EligibilityShell({
  title,
  intro,
  current,
  children,
}: {
  title: string;
  intro: string;
  // Path of this page, so the side navigation can mark it
  current: string;
  children: ReactNode;
}) {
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
                <Link href="/eligibility" className="nd-sub hover:text-(--on-dark)">
                  Eligibility
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-(--on-dark)">
                {title}
              </li>
            </ol>
          </nav>
          <RevealHeading
            as="h1"
            className="mt-6 font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl"
            text={title}
          />
          <p className="mt-4 max-w-2xl text-base text-(--on-dark)/80 sm:text-lg">{intro}</p>
        </div>
      </section>

      <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[16rem_1fr] lg:gap-16">
          <EligibilityNav current={current} />
          <div className="min-w-0">{children}</div>
        </div>
      </section>
    </>
  );
}
