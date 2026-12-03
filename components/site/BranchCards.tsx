import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { Anchor, ArrowRight, Plane, Shield } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { BRANCHES } from "../branches/data";
import { RevealHeading } from "./RevealHeading";

// Landing cards use their own portrait-friendly photos, not the /branches page photos
const CARD_PHOTOS: Record<string, { image: string; alt: string }> = {
  army: { image: "/hero/army-jungle.jpg", alt: "Malaysian Army soldiers during jungle training" },
  navy: { image: "/hero/navy.jpg", alt: "Royal Malaysian Navy sailors aboard a ship" },
  "air-force": {
    image: "/hero/airforce.jpg",
    alt: "Royal Malaysian Air Force helicopter above misty hills",
  },
};

const ICONS: Record<string, LucideIcon> = { army: Shield, navy: Anchor, "air-force": Plane };

const CARDS = BRANCHES.map((b) => ({
  slug: b.slug,
  // The official acronym, since the title already gives the English name
  tag: b.abbr,
  tagFull: b.malayName,
  title: b.name,
  text: b.summary,
  cta: `Explore ${b.name}`,
  href: `/branches/${b.slug}`,
  icon: ICONS[b.slug],
  logo: b.logo,
  accent: b.accent,
  onAccent: b.onAccent,
  ...CARD_PHOTOS[b.slug],
}));

// "exclude" hides one branch (used on a branch page to show only the others). "divided" draws a
// top line where the cards follow another plain section; on the landing page they sit under the hero.
export function BranchCards({ exclude, divided = false }: { exclude?: string; divided?: boolean }) {
  const cards = CARDS.filter((c) => c.slug !== exclude);
  return (
    <section className={`px-6 py-20 sm:px-8 lg:px-12 ${divided ? "border-t border-(--line)" : ""}`}>
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <RevealHeading
            className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl"
            text={exclude ? "Other branches" : "Angkatan Tentera Malaysia"}
          />
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            {exclude
              ? "Compare with the other services."
              : "Three services, one mission: defending Malaysia on land, at sea and in the air."}
          </p>
        </header>

        <ul className={`grid grid-cols-1 gap-6 ${exclude ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
          {cards.map((b) => {
            const Icon = b.icon;
            return (
              <li
                key={b.title}
                className={`nd-branch-card group relative isolate flex flex-col justify-between overflow-hidden bg-(--on-light) text-(--on-dark) ${
                  exclude
                    ? "aspect-[3/4] md:aspect-[4/3]"
                    : "aspect-[3/4] md:aspect-[3/5] lg:aspect-[3/4]"
                }`}
              >
                <Image
                  src={b.image}
                  alt={b.alt}
                  fill
                  sizes="(min-width: 768px) 33vw, 100vw"
                  className="-z-20 object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-(--on-light) via-(--on-light)/60 to-transparent to-70%" />

                <div className="p-5">
                  <span className="inline-flex items-center gap-2 bg-(--on-light)/60 py-1 pl-1 pr-3 backdrop-blur-sm">
                    <span
                      className="flex h-6 w-6 items-center justify-center"
                      style={{ backgroundColor: b.accent, color: b.onAccent }}
                    >
                      <Icon size={14} aria-hidden />
                    </span>
                    <abbr
                      title={b.tagFull}
                      className="font-(family-name:--font-rajdhani) text-xs font-bold uppercase tracking-widest no-underline"
                    >
                      {b.tag}
                    </abbr>
                  </span>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="flex items-center gap-3">
                    {b.logo ? (
                      <Image
                        src={b.logo.src}
                        alt=""
                        width={b.logo.width}
                        height={b.logo.height}
                        className="h-16 w-auto drop-shadow-[0_2px_6px_var(--shadow-logo)]"
                      />
                    ) : (
                      <span className="flex h-12 w-12 items-center justify-center border border-(--on-dark)/30">
                        <Icon size={24} aria-hidden />
                      </span>
                    )}
                    <h3 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase tracking-tight">
                      {b.title}
                    </h3>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-(--on-dark)/80 sm:text-base">
                    {b.text}
                  </p>
                  <Link
                    href={b.href}
                    className="nd-branch-btn group/btn mt-6 flex w-full items-center justify-between px-5 py-4 font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-wider sm:text-base"
                    style={{ "--bc": b.accent, "--bt": b.onAccent } as CSSProperties}
                  >
                    <span>{b.cta}</span>
                    <ArrowRight
                      size={20}
                      className="transition-transform group-hover/btn:translate-x-1"
                      aria-hidden
                    />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
