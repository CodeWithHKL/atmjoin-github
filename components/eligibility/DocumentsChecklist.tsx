import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { DOCUMENTS } from "./data";

// hideGeneralLink drops the link back to General requirements when the page is that page
export function DocumentsChecklist({
  hideGeneralLink = false,
  id,
}: {
  hideGeneralLink?: boolean;
  // Anchor id, so other pages can link straight to the list
  id?: string;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 border-t border-(--line) bg-(--sub) px-6 py-16 sm:px-8 lg:px-12 lg:py-20"
    >
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 max-w-3xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            Documents to prepare
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            Upload the first three before you apply to any intake. The rest are needed only when an
            intake asks for them; its page lists what it needs.
          </p>
        </header>

        <ul className="grid gap-3 sm:grid-cols-2">
          {DOCUMENTS.map((d) => (
            <li key={d} className="flex items-start gap-3 border border-(--line) bg-(--bg) p-4">
              <Check size={18} className="mt-0.5 shrink-0 text-(--muted)" aria-hidden />
              <span className="text-sm sm:text-base">{d}</span>
            </li>
          ))}
        </ul>

        {!hideGeneralLink && (
          <div className="mt-8">
            <Link
              href="/eligibility/general"
              className="nd-btn-wipe inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-8"
            >
              <span>General requirements</span>
              <ArrowRight size={18} aria-hidden className="relative" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
