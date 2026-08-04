import Link from "next/link";
import { ArrowRight, ClipboardList, Compass, Layers } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface Door {
  title: string;
  text: string;
  href: string;
  icon: LucideIcon;
}

const DOORS: Door[] = [
  {
    title: "Tracks",
    text: "Officer, Enlistment or Specialist: find your route.",
    href: "/careers/tracks",
    icon: Layers,
  },
  {
    title: "Intakes",
    text: "See what is open now and when it closes.",
    href: "/careers/intakes",
    icon: ClipboardList,
  },
  {
    title: "Find your fit",
    text: "Answer a few questions and get a suggestion.",
    href: "/find-your-fit",
    icon: Compass,
  },
];

// Starting points as full-width tiles: by default the three in the Careers menu, or any list passed in (two or three)
export function CareerDoors({ doors = DOORS }: { doors?: Door[] }) {
  return (
    <ul
      className={`grid grid-cols-1 border-b border-(--line) ${doors.length === 2 ? "md:grid-cols-2" : "md:grid-cols-3"}`}
    >
      {doors.map((d) => {
        const Icon = d.icon;
        return (
          <li
            key={d.title}
            className="border-b border-(--line) last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0"
          >
            <Link
              href={d.href}
              className="nd-track-card group flex h-full items-center gap-5 px-6 py-8 sm:px-8 lg:px-12"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center bg-(--accent) text-(--on-accent)">
                <Icon size={22} aria-hidden />
              </span>
              <span className="flex-1">
                <span className="block font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight">
                  {d.title}
                </span>
                <span className="mt-1 block text-sm text-(--muted) sm:text-base">{d.text}</span>
              </span>
              <ArrowRight
                size={20}
                aria-hidden
                className="shrink-0 transition-transform group-hover:translate-x-1"
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
