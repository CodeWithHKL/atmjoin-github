import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FaqItem } from "./FaqItem";
import { FAQS } from "./faq";
import type { Faq } from "./faq";

// Expandable questions (native <details>, no client JS) with a link to the full FAQ
export function QuickAnswers({
  faqs = FAQS,
  title = "Quick answers",
  intro = "The questions people ask first.",
}: {
  faqs?: Faq[];
  title?: string;
  intro?: string;
}) {
  return (
    <section className="border-t border-(--line) px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            {title}
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">{intro}</p>
        </header>

        <ul className="border-t border-(--line)">
          {faqs.map((f) => (
            <FaqItem key={f.id} faq={f} />
          ))}
        </ul>

        <div className="mt-8">
          <Link
            href="/guide/faq"
            className="nd-btn-wipe inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-8"
          >
            <span>See all questions</span>
            <ArrowRight size={18} aria-hidden className="relative" />
          </Link>
        </div>
      </div>
    </section>
  );
}
