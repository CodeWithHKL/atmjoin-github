import Link from "next/link";
import { formatDate } from "@/components/careers/intakes";
import type { Branch, Track } from "@/generated/prisma/enums";
import type { OpenIntake } from "@/lib/fit";
import { messages } from "@/lib/messages/en";

const text = messages.findYourFit.result;
const MAX_SHOWN = 3;

// Lists the open intakes whose criteria fit the answers
export function OpenIntakeMatches({
  available,
  matches,
  missedNote,
  branchName,
  trackName,
}: {
  /** False when the intakes could not be loaded; only the link to the full list is shown. */
  available: boolean;
  matches: readonly OpenIntake[];
  missedNote: string | null;
  branchName: (branch: Branch) => string;
  trackName: (track: Track) => string;
}) {
  const shown = matches.slice(0, MAX_SHOWN);
  return (
    <section className="mt-6 border-l-4 border-(--glass-fg) pl-4">
      {available && (
        <>
          <h2 className="font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-tight">
            {text.openHeading}
          </h2>
          {shown.length === 0 ? (
            <p className="mt-2 font-semibold">{text.openNone}</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {shown.map((intake) => (
                <li key={intake.code}>
                  <Link
                    href={`/careers/intakes/${intake.code}`}
                    className="font-semibold underline underline-offset-4"
                  >
                    {intake.title}
                  </Link>
                  <p className="text-sm text-(--glass-muted)">
                    {text.openDetails(
                      branchName(intake.branch),
                      trackName(intake.track),
                      intake.ageMin,
                      intake.ageMax,
                      formatDate(intake.closesAt.slice(0, 10)),
                    )}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {missedNote && <p className="mt-2 text-sm text-(--glass-muted)">{missedNote}</p>}
          {shown.length > 0 && (
            <p className="mt-2 text-sm text-(--glass-muted)">
              {matches.length > shown.length && `${text.openShown(shown.length, matches.length)} `}
              {text.openNote}
            </p>
          )}
        </>
      )}
      <Link href="/careers/intakes" className="mt-2 inline-block font-semibold underline underline-offset-4">
        {text.seeAll}
      </Link>
    </section>
  );
}
