import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { CamoBackground } from "@/components/site/CamoBackground";
import type { BranchInfo } from "./data";

// One service: photo on one side, details on the other; flips side on alternate rows (desktop only)
export function BranchSection({ branch: b, flip }: { branch: BranchInfo; flip: boolean }) {
  const solid = { "--accent": b.accent, "--on-accent": b.onAccent } as CSSProperties;

  return (
    <section
      id={b.slug}
      className="relative isolate scroll-mt-24 overflow-hidden border-t border-(--line) px-6 py-16 sm:px-8 lg:px-12 lg:py-20"
    >
      <CamoBackground tint={b.accent} />
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div
          className={`relative aspect-[4/3] overflow-hidden bg-(--on-light) ${flip ? "lg:order-2" : ""}`}
        >
          <Image
            src={b.image}
            alt={b.alt}
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            style={{ objectPosition: b.position }}
            className="object-cover"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-1.5"
            style={{ backgroundColor: b.accent }}
          />
        </div>

        <div>
          <div className="flex items-center gap-4">
            <Image
              src={b.logo.src}
              alt=""
              width={b.logo.width}
              height={b.logo.height}
              className="h-16 w-auto"
            />
            <div>
              <p className="font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
                {b.abbr}
              </p>
              <h2 className="font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight lg:text-6xl">
                {b.name}
              </h2>
            </div>
          </div>

          <p className="mt-6 font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
            {b.tagline}
          </p>
          <p className="mt-3 max-w-xl text-base text-(--muted) sm:text-lg">{b.description}</p>

          <h3 className="mt-8 font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
            What you could do
          </h3>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {b.roles.map((r) => (
              <li key={r} className="flex items-start gap-2.5 text-sm sm:text-base">
                <Check
                  size={18}
                  className="mt-0.5 shrink-0"
                  style={{ color: b.accent }}
                  aria-hidden
                />
                {r}
              </li>
            ))}
          </ul>

          <h3 className="mt-8 font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
            Tracks open
          </h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {b.tracks.map((t) => (
              <li key={t} className="border border-(--line) px-3 py-1.5 text-sm font-semibold">
                {t}
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href={`/branches/${b.slug}`}
              className="nd-btn-wipe nd-btn-solid inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-8"
              style={solid}
            >
              <span>{`Explore ${b.name}`}</span>
              <ArrowRight size={18} aria-hidden className="relative" />
            </Link>
            <Link
              href={`/careers/intakes?branch=${b.slug}`}
              className="nd-btn-wipe inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-8"
            >
              <span>{`View ${b.name} intakes`}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
