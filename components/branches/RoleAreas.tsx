import Image from "next/image";
import {
  Anchor,
  Cog,
  Compass,
  Crosshair,
  HeartPulse,
  Plane,
  Radar,
  Radio,
  Shield,
  Truck,
  Waves,
  Wrench,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { BranchInfo, RoleIcon } from "./data";

const ICONS: Record<RoleIcon, LucideIcon> = {
  shield: Shield,
  radio: Radio,
  wrench: Wrench,
  heart: HeartPulse,
  crosshair: Crosshair,
  plane: Plane,
  anchor: Anchor,
  radar: Radar,
  compass: Compass,
  cog: Cog,
  waves: Waves,
  truck: Truck,
};

// Photo cards: the role's photo fills the card, a dark gradient keeps the text readable
export function RoleAreas({ branch: b }: { branch: BranchInfo }) {
  return (
    <section className="border-t border-(--line) px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            What you could do
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            {`Some of the areas you could work in with the ${b.name}.`}
          </p>
        </header>

        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {b.roleAreas.map((r) => {
            const Icon = ICONS[r.icon];
            return (
              <li
                key={r.title}
                className="group relative isolate flex min-h-[22rem] flex-col justify-between overflow-hidden bg-(--on-light) p-6 text-(--on-dark) sm:min-h-[26rem]"
              >
                <Image
                  src={r.image}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                  style={{ objectPosition: r.position }}
                  className="-z-20 object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-(--on-light) via-(--on-light)/60 to-(--on-light)/20" />

                <span
                  className="flex h-12 w-12 items-center justify-center"
                  style={{ backgroundColor: b.accent, color: b.onAccent }}
                >
                  <Icon size={22} aria-hidden />
                </span>

                <div>
                  <h3 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight">
                    {r.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-(--on-dark)/85 sm:text-base">
                    {r.text}
                  </p>
                </div>
                <div
                  className="absolute inset-x-0 bottom-0 h-1"
                  style={{ backgroundColor: b.accent }}
                />
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
