import { Info } from "lucide-react";
import { LegalHero } from "./LegalHero";
import { LegalSection } from "./LegalSection";
import { PROTOTYPE_NOTICE } from "./types";
import type { LegalSectionContent } from "./types";

// Title band like the guide pages, then one reading column: a contents list and numbered sections
export function LegalPage({
  title,
  intro,
  lastUpdated,
  sections,
}: {
  title: string;
  intro: string;
  lastUpdated: string;
  sections: LegalSectionContent[];
}) {
  return (
    <>
      <LegalHero title={title} intro={intro}>
        <p className="mt-2 text-sm text-(--on-dark)/70">Last updated {lastUpdated}</p>
        <p className="mt-6 flex max-w-2xl items-start gap-3 border border-(--on-dark)/20 p-4 text-sm text-(--on-dark)/70">
          <Info size={18} className="mt-0.5 shrink-0" aria-hidden />
          <span>{PROTOTYPE_NOTICE}</span>
        </p>
      </LegalHero>

      <div className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
        <div className="mx-auto max-w-3xl">
          <nav aria-labelledby="legal-contents" className="pb-10">
            <h2
              id="legal-contents"
              className="font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-tight"
            >
              On this page
            </h2>
            {/* Columns, not a grid, so the numbers read down each column */}
            <ol className="mt-4 list-decimal pl-6 marker:text-(--muted) sm:columns-2 sm:gap-x-12">
              {sections.map((section) => (
                <li key={section.id} className="mb-2 break-inside-avoid">
                  <a href={`#${section.id}`} className="nd-sub text-(--fg)">
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          {sections.map((section, i) => (
            <LegalSection key={section.id} number={i + 1} section={section} />
          ))}
        </div>
      </div>
    </>
  );
}
