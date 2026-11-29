import Link from "next/link";
import { ApplicationStatusBadge } from "@/components/applications/ApplicationStatusBadge";
import { formatDate } from "@/components/careers/intakes";
import { PageNav } from "@/components/portal/PageNav";
import { ResultCount } from "@/components/portal/ResultCount";
import { messages } from "@/lib/messages/en";
import type { Page } from "@/lib/pagination";
import type { BranchApplicantRow } from "@/lib/queries/branch-applicants";
import { branchApplicantsHref, type BranchApplicantFilters } from "./branch-applicant-filters";

const text = messages.recruiter.branchApplicants;

// One row per person: their name, how often they applied here, and their latest matching application
export function BranchApplicantResults({
  filters,
  result,
}: {
  filters: BranchApplicantFilters;
  result: Page<BranchApplicantRow>;
}) {
  return (
    <>
      <ResultCount page={result} noun={text.noun} />
      {result.items.length === 0 ? (
        <p className="mt-8 text-(--muted)">{text.empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-(--line) border-y border-(--line)">
          {result.items.map((row) => (
            <li
              key={row.applicantId}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5"
            >
              <div>
                <Link
                  href={`/recruiter/applicants/${row.applicantId}`}
                  className="nd-sub font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-tight"
                >
                  {row.name}
                </Link>
                <p className="mt-1 text-sm text-(--muted)">
                  {text.applications(row.applicationCount)}
                </p>
                <p className="mt-1 text-sm">
                  <span className="font-semibold">{text.latest}:</span> {row.latest.intakeTitle} ·{" "}
                  {row.latest.code} · {text.applied(formatDate(row.latest.appliedOn))} ·{" "}
                  {text.stage(messages.stage[row.latest.currentStage])}
                </p>
              </div>
              <ApplicationStatusBadge status={row.latest.status} />
            </li>
          ))}
        </ul>
      )}
      <PageNav
        page={result.page}
        pageCount={result.pageCount}
        hrefFor={(next) => branchApplicantsHref(filters, next)}
      />
    </>
  );
}
