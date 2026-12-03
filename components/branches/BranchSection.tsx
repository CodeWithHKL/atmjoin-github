import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import type { BranchInfo } from "./data";

// One service: full-bleed photo with the details overlaid; text side flips on alternate rows (desktop only)
export function BranchSection({ branch: b, flip }: { branch: BranchInfo; flip: boolean }) {
  const solid = { "--accent": b.accent, "--on-accent": b.onAccent } as CSSProperties;

  return (
    <section
      id={b.slug}
      className="relative isolate scroll-mt-24 overflow-hidden border-t border-(--band-edge) bg-(--band) px-6 py-16 text-(--on-dark) sm:px-8 lg:px-12 lg:py-24"
    >
      <Image
        src={b.image}
        alt={b.alt}
        fill
        sizes="100vw"
        style={{ objectPosition: b.position }}
        className="-z-20 object-cover"
      />
      {/* Scrim is dark behind the text and clears toward the subject; stronger on mobile where text spans the width */}
      <div
        aria-hidden
        className={`absolute inset-0 -z-10 ${
          flip
            ? "bg-[linear-gradient(to_top,color-mix(in_srgb,var(--band)_92%,transparent),color-mix(in_srgb,var(--band)_70%,transparent))] lg:bg-[linear-gradient(to_left,color-mix(in_srgb,var(--band)_94%,transparent)_0%,color-mix(in_srgb,var(--band)_80%,transparent)_45%,transparent_85%)]"
            : "bg-[linear-gradient(to_top,color-mix(in_srgb,var(--band)_92%,transparent),color-mix(in_srgb,var(--band)_70%,transparent))] lg:bg-[linear-gradient(to_right,color-mix(in_srgb,var(--band)_94%,transparent)_0%,color-mix(in_srgb,var(--band)_80%,transparent)_45%,transparent_85%)]"
        }`}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-1.5"
        style={{ backgroundColor: b.accent }}
        aria-hidden
      />

      <div className={`mx-auto flex max-w-7xl ${flip ? "lg:justify-end" : ""}`}>
        <div className="w-full lg:max-w-xl">
          <div className="flex items-center gap-4">
            <Image
              src={b.logo.src}
              alt=""
              width={b.logo.width}
              height={b.logo.height}
              className="h-16 w-auto"
            />
            <div>
              <p className="font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--on-dark)/75">
                {b.malayName}
              </p>
              <h2 className="font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight lg:text-6xl">
                {b.name}
              </h2>
            </div>
          </div>

          <p className="mt-6 font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
            {b.tagline}
          </p>
          <p className="mt-3 max-w-xl text-base text-(--on-dark)/75 sm:text-lg">{b.description}</p>

          <h3 className="mt-8 font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--on-dark)/75">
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

          <h3 className="mt-8 font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--on-dark)/75">
            Tracks open
          </h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {b.tracks.map((t) => (
              <li
                key={t}
                className="border border-(--on-dark)/40 px-3 py-1.5 text-sm font-semibold"
              >
                {t}
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href={`/branches/${b.slug}`}
              className="nd-btn-wipe nd-btn-solid nd-btn-on-photo inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-8"
              style={solid}
            >
              <span>{`Explore ${b.name}`}</span>
              <ArrowRight size={18} aria-hidden className="relative" />
            </Link>
            <Link
              href={`/careers/intakes?branch=${b.slug}`}
              className="nd-btn-wipe inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-8"
              // The default outline follows the page foreground, which is dark in light mode and vanishes on the dark photo
              style={{ borderColor: b.accent }}
            >
              <span>{`View ${b.name} intakes`}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
