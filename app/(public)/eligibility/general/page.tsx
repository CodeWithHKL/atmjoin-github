import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import { FindYourFit } from "@/components/site/FindYourFit";
import { ApplyStrip } from "@/components/eligibility/ApplyStrip";
import { DocumentsChecklist } from "@/components/eligibility/DocumentsChecklist";
import { EligibilityShell } from "@/components/eligibility/EligibilityShell";
import { RequirementGroup } from "@/components/eligibility/RequirementGroup";
import { TrackDifferences } from "@/components/eligibility/TrackDifferences";
import { REQUIREMENT_GROUPS } from "@/components/eligibility/data";
import { STAGES } from "@/components/process/stages";

export const metadata: Metadata = { title: "General requirements | ATM Join" };

export default function GeneralRequirementsPage() {
  return (
    <>
      <EligibilityShell
        title="General requirements"
        intro="These apply to every applicant. Your track adds its own requirements."
        current="/eligibility/general"
      >
        <p className="mb-8 flex items-start gap-3 border border-(--line) bg-(--sub) p-4 text-sm text-(--muted)">
          <Info size={18} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            Draft wording. Figures and conditions marked &ldquo;To be confirmed by ATM&rdquo; will
            be filled in from the approved recruitment requirements.
          </span>
        </p>

        {REQUIREMENT_GROUPS.map((g) => (
          <RequirementGroup key={g.id} group={g} />
        ))}

        <section className="border-t border-(--line) py-8">
          <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
            After you meet these requirements
          </h2>
          <p className="mt-3 max-w-xl text-(--muted)">
            Meeting the requirements gets you into selection. Every application then goes through
            five stages, in the same order.
          </p>
          <ol className="mt-4 flex flex-wrap gap-2">
            {STAGES.map((st, i) => (
              <li
                key={st.title}
                className="border border-(--line) px-3.5 py-1.5 text-sm font-semibold"
              >
                {`${i + 1}. ${st.title}`}
              </li>
            ))}
          </ol>
          <Link
            href="/guide/five-stages"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-(--muted) underline-offset-4 transition-colors hover:decoration-(--fg) sm:text-base"
          >
            Read the five stages
            <ArrowRight size={16} aria-hidden />
          </Link>
        </section>

        <section className="border-t border-(--line) py-8">
          <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
            Not sure you qualify?
          </h2>
          <p className="mt-3 max-w-xl text-(--muted)">
            Requirements are checked during selection. If something is unclear, read the{" "}
            <Link href="/guide/faq" className="nd-sub font-semibold text-(--fg)">
              FAQ
            </Link>{" "}
            or{" "}
            <Link href="/guide/contact" className="nd-sub font-semibold text-(--fg)">
              contact us
            </Link>
            .
          </p>
        </section>
      </EligibilityShell>

      <TrackDifferences />
      <DocumentsChecklist hideGeneralLink />
      <ApplyStrip />
      <FindYourFit />
    </>
  );
}
