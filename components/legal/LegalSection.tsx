import Link from "next/link";
import type { LegalSectionContent } from "./types";

const TO_BE_CONFIRMED = "To be confirmed by ATM";

export function LegalSection({
  number,
  section,
}: {
  number: number;
  section: LegalSectionContent;
}) {
  const headingId = `${section.id}-heading`;
  return (
    // scroll-mt clears the sticky navbar when a contents link jumps here
    <section
      id={section.id}
      aria-labelledby={headingId}
      className="scroll-mt-28 border-t border-(--line) py-10"
    >
      <h2
        id={headingId}
        className="flex items-baseline gap-3 font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight sm:text-3xl"
      >
        <span className="text-(--muted)">{number}.</span>
        <span>{section.title}</span>
      </h2>

      <div className="mt-4 space-y-4 text-(--fg)/90 sm:text-lg">
        {section.paragraphs?.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}

        {section.terms && (
          <dl className="space-y-4">
            {section.terms.map((t) => (
              <div key={t.term}>
                <dt className="font-semibold text-(--fg)">{t.term}</dt>
                <dd className="mt-1">{t.text}</dd>
              </div>
            ))}
          </dl>
        )}

        {section.points && (
          <ul className="list-disc space-y-2 pl-6 marker:text-(--muted)">
            {section.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        )}

        {section.closing?.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}

        {section.toBeConfirmed && (
          <p>
            <span className="border border-(--line) px-2 py-0.5 text-xs font-bold uppercase tracking-wider">
              {TO_BE_CONFIRMED}
            </span>
          </p>
        )}

        {section.link && (
          <p>
            {section.link.before}
            <Link href={section.link.href} className="nd-sub font-semibold text-(--fg)">
              {section.link.label}
            </Link>
            {section.link.after}
          </p>
        )}
      </div>
    </section>
  );
}
