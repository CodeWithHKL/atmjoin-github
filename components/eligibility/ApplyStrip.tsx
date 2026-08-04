import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function ApplyStrip() {
  return (
    <section className="border-t border-(--line) px-6 py-14 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight sm:text-4xl">
            Ready to apply?
          </h2>
          <p className="mt-1 text-(--muted)">
            See what is open now, or read how the application works.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/careers/intakes"
            className="nd-btn-wipe nd-btn-solid inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-8"
          >
            <span>View open intakes</span>
            <ArrowRight size={18} aria-hidden className="relative" />
          </Link>
          <Link
            href="/guide/how-to-apply"
            className="nd-btn-wipe inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-8"
          >
            <span>How to apply</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
