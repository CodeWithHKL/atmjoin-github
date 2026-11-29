import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CamoBackground } from "@/components/site/CamoBackground";

// The strip is dark camo in both themes, so the buttons read it as dark mode: white ink (--fg) on a dark
// background (--bg). The solid button's hover wipes in --fg with --bg text, so both must be set, or light mode gets
// white on white. Never set a variable to itself (as in "--accent: var(--accent)"): that makes it invalid.
const BUTTON_VARS = { "--fg": "var(--on-dark)", "--bg": "var(--on-light)" } as CSSProperties;

export function ApplyStrip() {
  return (
    // Dark digital camo, the same in both themes, with yellow edges above and below so the strip reads as a call to action
    <section
      style={BUTTON_VARS}
      className="relative isolate overflow-hidden border-y-4 border-(--accent) px-6 py-14 text-(--on-dark) sm:px-8 lg:px-12"
    >
      <CamoBackground />
      <div className="mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight sm:text-4xl">
            Ready to apply?
          </h2>
          <p className="mt-1 text-(--on-dark)/85">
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
