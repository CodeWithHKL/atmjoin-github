import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import type { Faq } from "./faq";

// One question as a native <details> row (closed by default, no client JS). open forces it open, used while searching.
export function FaqItem({ faq: f, open = false }: { faq: Faq; open?: boolean }) {
  return (
    <li className="border-b border-(--line)">
      <details className="group" open={open || undefined}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight [&::-webkit-details-marker]:hidden">
          {f.question}
          <Plus
            size={22}
            aria-hidden
            className="shrink-0 transition-transform group-open:rotate-45"
          />
        </summary>
        <div className="pb-6 text-(--muted)">
          <p className="max-w-2xl">{f.answer}</p>
          {f.link && (
            <Link
              href={f.link.href}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-(--fg) underline decoration-(--muted) underline-offset-4 hover:decoration-(--fg)"
            >
              {f.link.label}
              <ArrowRight size={14} aria-hidden />
            </Link>
          )}
        </div>
      </details>
    </li>
  );
}
