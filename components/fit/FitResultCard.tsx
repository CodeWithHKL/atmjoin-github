"use client";

import Image from "next/image";
import Link from "next/link";
import { use, useEffect, useRef } from "react";
import { ArrowRight, Check, RotateCcw, X } from "lucide-react";
import { BRANCHES } from "@/components/branches/data";
import { TRACKS } from "@/components/careers/tracks";
import type { Branch, Track } from "@/generated/prisma/enums";
import { findYourFit, type FitAnswers, type OpenIntake } from "@/lib/fit";
import { messages } from "@/lib/messages/en";
import { OpenIntakeMatches } from "./OpenIntakeMatches";
import { branchSlug, trackSlug } from "./slugs";

const text = messages.findYourFit.result;

const branchInfo = (branch: Branch) => BRANCHES.find((b) => b.slug === branchSlug(branch));
const branchName = (branch: Branch) => branchInfo(branch)?.name ?? branch;
const trackName = (track: Track) => TRACKS.find((t) => t.id === trackSlug(track))?.name ?? track;

const BAR_COLOUR: Record<Branch, string> = {
  ARMY: "bg-(--branch-army)",
  NAVY: "bg-(--branch-navy)",
  AIR_FORCE: "bg-(--branch-air)",
};

export function FitResultCard({
  answers,
  openIntakes,
  onRestart,
}: {
  answers: FitAnswers;
  openIntakes: Promise<OpenIntake[] | null>;
  onRestart: () => void;
}) {
  const intakes = use(openIntakes);
  const result = findYourFit(answers, intakes ?? []);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // The heading only renders once the intakes have loaded, so focus is set here
  useEffect(() => headingRef.current?.focus(), []);
  const top = result.branches[0].branch;
  const track = result.suggestedTrack;
  const logo = branchInfo(top)?.logo;

  return (
    <div className="text-(--glass-fg)">
      <header className="flex items-center gap-5 sm:gap-6">
        {logo && (
          <Image
            key={logo.src}
            src={logo.src}
            alt={text.emblemAlt(branchName(top))}
            width={logo.width}
            height={logo.height}
            className="h-20 w-auto shrink-0 drop-shadow-[0_2px_8px_var(--shadow-logo)] sm:h-28"
          />
        )}
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-(--glass-muted)">{text.eyebrow}</p>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="mt-2 font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight outline-none sm:text-6xl"
          >
            {text.title(branchName(top), track ? trackName(track) : null)}
          </h1>
        </div>
      </header>
      <p className="mt-4 text-lg text-(--glass-muted)">{text.branchReason[top]}</p>
      {track && track !== answers.preferredTrack && (
        <p className="mt-2 text-(--glass-muted)">
          {text.preferredClosed(trackName(answers.preferredTrack), trackName(track))}
        </p>
      )}
      {!track && (
        <p className="mt-2 font-semibold">
          {result.openMatches.length > 0 ? text.noTrackHere(branchName(top)) : text.noTrack}
        </p>
      )}

      <OpenIntakeMatches
        available={intakes !== null}
        matches={result.openMatches}
        missedNote={
          track && result.openMisses > 0
            ? text.openMisses(result.openMisses, branchName(top), trackName(track))
            : null
        }
        branchName={branchName}
        trackName={trackName}
      />

      <div className="mt-8 grid gap-8 sm:grid-cols-2">
        <section>
          <h2 className="font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-tight">
            {text.matchHeading}
          </h2>
          <ul className="mt-4 space-y-3">
            {result.branches.map((b) => (
              <li key={b.branch}>
                <div className="flex justify-between text-sm font-semibold">
                  <span>{branchName(b.branch)}</span>
                  <span>{b.percent}%</span>
                </div>
                <div
                  className="mt-1 h-2 w-full bg-(--glass-meter-track)"
                  role="img"
                  aria-label={text.matchLabel(branchName(b.branch), b.percent)}
                >
                  <div className={`h-full ${BAR_COLOUR[b.branch]}`} style={{ width: `${b.percent}%` }} />
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-(--glass-muted)">{text.matchNote}</p>
        </section>

        <section>
          <h2 className="font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-tight">
            {text.tracksHeading}
          </h2>
          <ul className="mt-4 space-y-3">
            {result.tracks.map((t) => (
              <li key={t.track} className="flex gap-3">
                {t.eligible || t.openMatches > 0 ? (
                  <Check size={20} aria-hidden className="mt-0.5 shrink-0" />
                ) : (
                  <X size={20} aria-hidden className="mt-0.5 shrink-0" />
                )}
                <div>
                  <Link href={`/eligibility/${trackSlug(t.track)}`} className="font-semibold underline underline-offset-4">
                    {trackName(t.track)}
                  </Link>
                  <p className="text-sm text-(--glass-muted)">
                    {t.eligible
                      ? text.eligible
                      : t.openMatches > 0
                        ? text.eligibleByIntake(t.openMatches)
                        : t.blockers.map((blocker) => text.blockers[blocker]).join(". ")}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm text-(--glass-muted)">{text.tracksNote}</p>
        </section>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Link
          href={`/branches/${branchSlug(top)}`}
          className="nd-btn-wipe nd-btn-solid inline-flex items-center gap-3 font-(family-name:--font-rajdhani)"
        >
          <span>{text.exploreBranch(branchName(top))}</span>
          <ArrowRight size={18} aria-hidden className="relative" />
        </Link>
        <button
          type="button"
          onClick={onRestart}
          className="inline-flex items-center gap-2 font-(family-name:--font-rajdhani) font-semibold uppercase tracking-wide hover:underline"
        >
          <RotateCcw size={18} aria-hidden />
          {messages.findYourFit.restart}
        </button>
      </div>

      <p className="mt-6 text-xs text-(--glass-muted)">{text.disclaimer}</p>
    </div>
  );
}
