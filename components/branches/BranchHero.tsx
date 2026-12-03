import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { RevealHeading } from "@/components/site/RevealHeading";
import type { BranchInfo } from "./data";

// Shorter than the landing hero: photo, emblem, name, tagline and the two main actions
export function BranchHero({ branch: b }: { branch: BranchInfo }) {
  const solid = { "--accent": b.accent, "--on-accent": b.onAccent } as CSSProperties;

  return (
    <section className="relative isolate flex min-h-[32rem] lg:min-h-[40rem] items-end overflow-hidden bg-(--on-light) text-(--on-dark)">
      <Image
        src={b.heroImage}
        alt={b.heroAlt}
        fill
        priority
        sizes="100vw"
        style={{ objectPosition: b.heroPosition }}
        className="-z-20 object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-(--on-light)/45" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-(--on-light) via-(--on-light)/40 to-(--on-light)/10" />
      <div className="absolute inset-x-0 bottom-0 h-1.5" style={{ backgroundColor: b.accent }} />

      <div className="mx-auto w-full max-w-7xl px-6 pb-14 pt-24 sm:px-8 lg:px-12 lg:pb-20">
        <nav aria-label="Breadcrumb" className="text-sm text-(--on-dark)/80">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="nd-sub hover:text-(--on-dark)">
                Home
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link href="/branches" className="nd-sub hover:text-(--on-dark)">
                Branches
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-(--on-dark)">
              {b.name}
            </li>
          </ol>
        </nav>

        <div className="mt-6 flex items-center gap-5">
          <Image
            src={b.logo.src}
            alt=""
            width={b.logo.width}
            height={b.logo.height}
            priority
            className="h-20 w-auto drop-shadow-[0_2px_8px_var(--shadow-logo)] sm:h-24"
          />
          <div>
            <p className="font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--on-dark)/80">
              {b.malayName}
            </p>
            <RevealHeading
              as="h1"
              className="font-(family-name:--font-rajdhani) text-6xl font-bold uppercase leading-none tracking-tight sm:text-7xl lg:text-8xl"
              text={b.name}
            />
          </div>
        </div>

        <p className="mt-5 font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight sm:text-3xl">
          {b.tagline}
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={`/careers/intakes?branch=${b.slug}`}
            className="nd-btn-wipe nd-btn-solid inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-8"
            style={solid}
          >
            <span>{`View ${b.name} intakes`}</span>
            <ArrowRight size={18} aria-hidden className="relative" />
          </Link>
          <Link
            href="/find-your-fit"
            className="nd-btn-wipe inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-8"
            style={{ "--fg": "var(--on-dark)" } as CSSProperties}
          >
            <span>Find your fit</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
