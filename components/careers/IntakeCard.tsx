import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, Check, Clock, ExternalLink, MapPin } from "lucide-react";
import { messages } from "@/lib/messages/en";
import type { Intake, Status } from "./intakes";

const STATUS: Record<Status, { label: string; dot: string }> = {
  open: { label: "Open", dot: "var(--status-open)" },
  soon: { label: "Opening soon", dot: "var(--status-soon)" },
  closed: { label: "Closed", dot: "var(--muted)" },
};

const mapsUrl = (i: Intake) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${i.base}, ${i.area}`)}`;

// One recruitment drive, used on the landing, branch pages and the Intakes page
export function IntakeCard({ intake: i }: { intake: Intake }) {
  return (
    <li className="nd-intake-card flex flex-col border border-(--line) bg-(--bg)">
      <div className="h-1.5" style={{ backgroundColor: i.branchColor }} />
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-3 text-sm font-semibold">
            <Image
              src={i.logo.src}
              alt=""
              width={i.logo.width}
              height={i.logo.height}
              className="h-10 w-auto"
            />
            {i.branch}
          </span>
          <span className="flex items-center gap-2 border border-(--line) px-2.5 py-1 text-xs font-bold uppercase tracking-wider">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: STATUS[i.status].dot }}
              aria-hidden
            />
            {STATUS[i.status].label}
          </span>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="inline-block bg-(--accent) px-2.5 py-1 font-(family-name:--font-rajdhani) text-xs font-bold uppercase tracking-widest text-(--on-accent)">
            {i.track}
          </span>
          {i.applied && (
            <span className="inline-flex items-center gap-1.5 border border-(--fg) px-2.5 py-1 font-(family-name:--font-rajdhani) text-xs font-bold uppercase tracking-widest">
              <Check size={14} className="text-(--status-open)" aria-hidden />
              {messages.intakeDetail.appliedLabel}
            </span>
          )}
        </div>

        {/* At least two lines tall (leading-tight is 1.25em a line), so the details below line up across cards
            whether or not the title wraps */}
        <h3 className="mt-3 min-h-[2.5em] font-(family-name:--font-rajdhani) text-2xl font-bold uppercase leading-tight tracking-tight sm:text-3xl">
          {i.title}
        </h3>

        <dl className="mt-5 flex-1 space-y-2.5 text-sm sm:text-base">
          <div className="flex items-start gap-3">
            <dt className="sr-only">Location</dt>
            <MapPin size={18} className="mt-0.5 shrink-0 text-(--muted)" aria-hidden />
            <dd>
              <a
                href={mapsUrl(i)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold underline decoration-(--muted) underline-offset-4 transition-colors hover:decoration-(--fg)"
              >
                {i.base}
                <ExternalLink size={14} aria-hidden />
                <span className="sr-only">(opens Google Maps in a new tab)</span>
              </a>
              <span className="block text-sm text-(--muted)">{i.area}</span>
            </dd>
          </div>
          <div className="flex items-start gap-3">
            <dt className="sr-only">Intake dates</dt>
            <CalendarDays size={18} className="mt-0.5 shrink-0 text-(--muted)" aria-hidden />
            <dd>{i.dates}</dd>
          </div>
          <div className="flex items-start gap-3">
            <dt className="sr-only">Time</dt>
            <Clock size={18} className="mt-0.5 shrink-0 text-(--muted)" aria-hidden />
            <dd className="font-semibold">{i.timeLabel}</dd>
          </div>
        </dl>

        <Link
          href={`/careers/intakes/${i.slug}`}
          className="nd-btn-wipe nd-btn-solid mt-6 flex w-full items-center justify-between font-(family-name:--font-rajdhani)"
          style={{ "--accent": i.branchColor, "--on-accent": i.onBranch } as CSSProperties}
        >
          <span>View details</span>
          <ArrowRight size={18} aria-hidden className="relative" />
        </Link>
      </div>
    </li>
  );
}
