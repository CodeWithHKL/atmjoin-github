import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { STAGES } from "../process/stages";
import { STAGE_DETAILS } from "../process/stageDetails";
import { TRACKS } from "../careers/tracks";
import { TRACK_ELIGIBILITY } from "../eligibility/trackRequirements";

// One application stage: what happens, how to prepare, what it means for each track, and where to read more
export function StageSection({ index }: { index: number }) {
  const stage = STAGES[index];
  const detail = STAGE_DETAILS[stage.title];
  const Icon = stage.icon;

  return (
    <section
      id={stage.title.toLowerCase()}
      className="scroll-mt-28 border-t border-(--line) py-8 first:border-t-0 first:pt-0"
    >
      <div className="flex items-center gap-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center bg-(--accent) font-(family-name:--font-rajdhani) text-3xl font-bold text-(--on-accent)">
          {index + 1}
        </span>
        <div>
          <p className="flex items-center gap-2 font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
            <Icon size={16} aria-hidden />
            {`Stage ${index + 1}`}
          </p>
          <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
            {stage.title}
          </h2>
        </div>
      </div>
      <p className="mt-4 max-w-xl text-(--muted)">{stage.text}.</p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="border border-(--line) bg-(--bg) p-5">
          <h3 className="font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
            What happens
          </h3>
          <ul className="mt-3 space-y-2">
            {detail.whatHappens.map((t) => (
              <li key={t} className="flex items-start gap-2.5 text-sm sm:text-base">
                <Check size={18} className="mt-0.5 shrink-0" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <div className="border border-(--line) bg-(--bg) p-5">
          <h3 className="font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
            How to prepare
          </h3>
          <ul className="mt-3 space-y-2">
            {detail.prepare.map((t) => (
              <li key={t} className="flex items-start gap-2.5 text-sm sm:text-base">
                <Check size={18} className="mt-0.5 shrink-0 text-(--muted)" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 border border-(--line) bg-(--sub) p-5">
        <h3 className="font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
          By track
        </h3>
        <dl className="mt-3 space-y-3">
          {TRACKS.map((t) => (
            <div key={t.id} className="grid gap-1 sm:grid-cols-[8rem_1fr] sm:gap-4">
              <dt className="font-semibold">
                <Link
                  href={`/eligibility/${t.id}`}
                  className="underline decoration-(--muted) underline-offset-4 hover:decoration-(--fg)"
                >
                  {t.name}
                </Link>
              </dt>
              <dd className="text-sm text-(--muted) sm:text-base">
                {TRACK_ELIGIBILITY[t.id]?.stageNotes[index] ?? stage.text}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        {detail.tbc.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {detail.tbc.map((t) => (
              <li
                key={t}
                className="border border-(--line) px-2 py-1 text-xs font-bold uppercase tracking-wider text-(--muted)"
              >
                {`${t}: to be confirmed by ATM`}
              </li>
            ))}
          </ul>
        )}
        {detail.link && (
          <Link
            href={detail.link.href}
            className="inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-(--muted) underline-offset-4 transition-colors hover:decoration-(--fg) sm:text-base"
          >
            {detail.link.label}
            <ArrowRight size={16} aria-hidden />
          </Link>
        )}
      </div>
    </section>
  );
}
