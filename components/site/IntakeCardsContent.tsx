import { connection } from "next/server";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BRANCHES } from "../branches/data";
import { IntakeCard } from "../careers/IntakeCard";
import { BRANCH_FROM_SLUG, TRACK_FROM_ID, toIntake } from "../careers/intakes";
import { malaysiaNow } from "@/lib/clock";
import { listAppliedIntakeIds } from "@/lib/queries/intake-detail";
import { listPublicIntakes } from "@/lib/queries/intakes";
import { TRACKS } from "../careers/tracks";
import { RevealHeading } from "./RevealHeading";

const MAX_CARDS = 3;

// With a branch slug the list is filtered to that branch (branch pages); with a track id, to that track (eligibility pages)
export async function IntakeCardsContent({ branch, track }: { branch?: string; track?: string }) {
  // Intakes open and close by date, so this is read at request time, never prerendered
  await connection();
  const info = BRANCHES.find((b) => b.slug === branch);
  const trackInfo = TRACKS.find((t) => t.id === track);
  const now = malaysiaNow();
  const { items } = await listPublicIntakes(
    {
      branch: info && BRANCH_FROM_SLUG[info.slug],
      track: trackInfo && TRACK_FROM_ID[trackInfo.id],
    },
    MAX_CARDS,
  );
  const applied = await listAppliedIntakeIds(items.map((card) => card.id));
  const shown = items.map((card) => toIntake(card, now, applied.has(card.id)));
  const label = info?.name ?? trackInfo?.name;
  const seeAll = new URLSearchParams();
  if (info) seeAll.set("branch", info.slug);
  if (trackInfo) seeAll.set("track", trackInfo.id);
  const qs = seeAll.toString();

  return (
    <section className="border-t border-(--line) px-6 py-20 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <div>
            <RevealHeading
              className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl"
              text={label ? `Open ${label} intakes` : "Open intakes now"}
            />
            <p className="mt-4 text-base text-(--muted) sm:text-lg">
              {label
                ? `Apply to a current ${label} recruitment drive.`
                : "Apply to a current recruitment drive."}
            </p>
          </div>
        </header>

        <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {shown.map((i) => (
            <IntakeCard key={i.slug} intake={i} />
          ))}
        </ul>

        <div className="mt-10 flex justify-center">
          <Link
            href={qs ? `/careers/intakes?${qs}` : "/careers/intakes"}
            className="nd-btn-wipe inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-10"
          >
            <span>{label ? `See all ${label} intakes` : "See all intakes"}</span>
            <ArrowRight size={18} aria-hidden className="relative" />
          </Link>
        </div>
      </div>
    </section>
  );
}
