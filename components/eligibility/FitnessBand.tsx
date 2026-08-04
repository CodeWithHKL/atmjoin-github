import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

const STEPS = [
  "A medical examination",
  "A fitness test for your track",
  "Follow-up checks if the doctors need them",
];

// High-level only: no numbers or standards here, those belong on the Medical and Physical page
export function FitnessBand() {
  return (
    <section className="border-t border-(--line) px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="relative aspect-[4/3] overflow-hidden bg-(--on-light)">
          <Image
            src="/hero/benefits.jpg"
            alt="Malaysian Armed Forces personnel in a classroom session on patient evacuation"
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 h-1.5 bg-(--accent)" />
        </div>

        <div>
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            Medical and Physical
          </h2>
          <p className="mt-4 max-w-xl text-base text-(--muted) sm:text-lg">
            Service life is physical, so every applicant is checked for fitness and health. Start
            preparing early.
          </p>
          <ul className="mt-6 space-y-3">
            {STEPS.map((s) => (
              <li key={s} className="flex items-start gap-3 text-base">
                <Check size={20} className="mt-0.5 shrink-0" aria-hidden />
                {s}
              </li>
            ))}
          </ul>
          <Link
            href="/eligibility/medical-and-physical"
            className="nd-btn-wipe nd-btn-solid mt-8 inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-8"
          >
            <span>Medical and Physical details</span>
            <ArrowRight size={18} aria-hidden className="relative" />
          </Link>
        </div>
      </div>
    </section>
  );
}
