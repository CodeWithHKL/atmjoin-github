import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Info } from "lucide-react";
import { FindYourFit } from "@/components/site/FindYourFit";
import { IntakeCards } from "@/components/site/IntakeCards";
import { ApplyStrip } from "@/components/eligibility/ApplyStrip";
import { EligibilityShell } from "@/components/eligibility/EligibilityShell";
import { RequirementGroup } from "@/components/eligibility/RequirementGroup";
import { SelectionSteps } from "@/components/eligibility/SelectionSteps";
import { ServiceEntries } from "@/components/eligibility/ServiceEntries";
import { TRACK_ELIGIBILITY } from "@/components/eligibility/trackRequirements";
import { TRACKS } from "@/components/careers/tracks";

// Only tracks that have content yet get a page; any other value is a 404
const ids = Object.keys(TRACK_ELIGIBILITY);

export function generateStaticParams() {
  return ids.map((track) => ({ track }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ track: string }>;
}): Promise<Metadata> {
  const { track } = await params;
  const t = TRACKS.find((x) => x.id === track);
  return {
    title: t && ids.includes(track) ? `${t.name} eligibility | ATM Join` : "Not found | ATM Join",
  };
}

export default async function TrackEligibilityPage({
  params,
}: {
  params: Promise<{ track: string }>;
}) {
  const { track } = await params;
  const t = TRACKS.find((x) => x.id === track);
  const data = TRACK_ELIGIBILITY[track as keyof typeof TRACK_ELIGIBILITY];
  if (!t || !data) notFound();

  return (
    <>
      <EligibilityShell
        title={`${t.name} eligibility`}
        intro={data.intro}
        current={`/eligibility/${t.id}`}
      >
        <p className="mb-8 flex items-start gap-3 border border-(--line) bg-(--sub) p-4 text-sm text-(--muted)">
          <Info size={18} className="mt-0.5 shrink-0" aria-hidden />
          <span>
            Draft wording. Figures and conditions marked &ldquo;To be confirmed by ATM&rdquo; will
            be filled in from the approved recruitment requirements.
          </span>
        </p>

        <section className="mb-8 border border-(--line) bg-(--bg) p-5 sm:p-6">
          <h2 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase leading-none tracking-tight sm:text-3xl">
            Start with the general requirements
          </h2>
          <p className="mt-3 max-w-xl text-sm text-(--muted) sm:text-base">
            Every applicant must pass the general requirements, whichever track you choose. They
            cover citizenship, health, character and the other conditions that apply to everyone.
            The requirements below are the ones specific to {t.name.toLowerCase()} applicants.
          </p>
          <Link
            href="/eligibility/general"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-(--muted) underline-offset-4 transition-colors hover:decoration-(--fg) sm:text-base"
          >
            Read the general requirements
            <ArrowRight size={16} aria-hidden />
          </Link>
        </section>

        <section className="border border-(--line) border-t-4 border-t-(--accent) bg-(--bg) p-5 sm:p-6">
          <h2 className="font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
            At a glance
          </h2>
          <dl className="mt-3 grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-(--muted)">
                Who it is for
              </dt>
              <dd className="mt-1 text-sm font-semibold sm:text-base">{t.forWho}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-(--muted)">
                Entry level
              </dt>
              <dd className="mt-1 text-sm font-semibold sm:text-base">{t.entry}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-wider text-(--muted)">
                You start as
              </dt>
              <dd className="mt-1 text-sm font-semibold sm:text-base">{t.start}</dd>
            </div>
          </dl>
        </section>

        <div className="mt-8">
          {data.groups.map((g) => (
            <RequirementGroup key={g.id} group={g} />
          ))}
        </div>

        <SelectionSteps trackName={t.name} notes={data.stageNotes} />
      </EligibilityShell>

      <ServiceEntries trackId={t.id} trackName={t.name} services={data.services} />
      <IntakeCards track={t.id} />
      <ApplyStrip />
      <FindYourFit />
    </>
  );
}
