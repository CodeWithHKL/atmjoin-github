import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Track } from "./tracks";

// One track: photo on one side, what it is, the career path and the next steps on the other; flips side on alternate rows (desktop only)
export function TrackSection({ track: t, flip }: { track: Track; flip: boolean }) {
  const Icon = t.icon;

  return (
    <section
      id={t.id}
      className="scroll-mt-24 border-t border-(--line) px-6 py-16 sm:px-8 lg:px-12 lg:py-20"
    >
      <div className="mx-auto grid max-w-7xl items-start gap-10 lg:grid-cols-2 lg:gap-16">
        <div
          className={`relative aspect-[4/3] overflow-hidden bg-(--on-light) lg:sticky lg:top-28 ${flip ? "lg:order-2" : ""}`}
        >
          <Image
            src={t.image}
            alt={t.alt}
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            style={{ objectPosition: t.position }}
            className="object-cover"
          />
          <span className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center bg-(--accent) text-(--on-accent)">
            <Icon size={20} aria-hidden />
          </span>
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-(--accent)" />
        </div>

        <div>
          <h2 className="font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight lg:text-6xl">
            {t.name}
          </h2>
          <p className="mt-4 font-semibold leading-snug">{t.forWho}</p>
          <p className="mt-3 max-w-xl text-base text-(--muted) sm:text-lg">{t.intro}</p>

          <h3 className="mt-8 font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
            Career path
          </h3>
          <ol className="mt-4 space-y-5">
            {t.pathway.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-(--accent) font-(family-name:--font-rajdhani) text-xl font-bold text-(--on-accent)">
                  {i + 1}
                </span>
                <div>
                  <h4 className="font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-tight">
                    {step.title}
                  </h4>
                  <p className="mt-0.5 text-sm text-(--muted) sm:text-base">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>

          <h3 className="mt-8 font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
            Typical roles
          </h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {t.roles.map((r) => (
              <li key={r} className="border border-(--line) px-3 py-1.5 text-sm font-semibold">
                {r}
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href={`/careers/intakes?track=${t.id}`}
              className="nd-btn-wipe nd-btn-solid inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-8"
            >
              <span>{`View ${t.name} intakes`}</span>
              <ArrowRight size={18} aria-hidden className="relative" />
            </Link>
            <Link
              href={`/eligibility/${t.id}`}
              className="nd-btn-wipe inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-8"
            >
              <span>{`Check ${t.name} eligibility`}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
