import Link from "next/link";
import { ApplicationStatusBadge } from "@/components/applications/ApplicationStatusBadge";
import { formatDate } from "@/components/careers/intakes";
import { PageNav } from "@/components/portal/PageNav";
import { ResultCount } from "@/components/portal/ResultCount";
import { messages } from "@/lib/messages/en";
import type { Page } from "@/lib/pagination";
import type { BranchApplicantRow } from "@/lib/queries/branch-applicants";
import { applicantsHref, type ApplicantFilters } from "./applicant-filters";

const text = messages.recruiter.branchApplicants;

// One row per person: their name, how often they applied, and their latest matching application
export function ApplicantResults({
  basePath,
  filters,
  result,
  allBranches,
}: {
  basePath: string;
  filters: ApplicantFilters;
  result: Page<BranchApplicantRow>;
  /** The super admin's list: counts every branch and names the branch of each application. */
  allBranches: boolean;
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
                  href={`${basePath}/${row.applicantId}`}
                  className="nd-sub font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-tight"
                >
                  {row.name}
                </Link>
                <p className="mt-1 text-sm text-(--muted)">
                  {allBranches
                    ? messages.admin.applicants.applications(row.applicationCount)
                    : text.applications(row.applicationCount)}
                </p>
                <p className="mt-1 text-sm">
                  <span className="font-semibold">{text.latest}:</span>{" "}
                  {allBranches && `${messages.admin.branch[row.latest.branch]} · `}
                  {row.latest.intakeTitle} · {row.latest.code} ·{" "}
                  {text.applied(formatDate(row.latest.appliedOn))} ·{" "}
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
        hrefFor={(next) => applicantsHref(basePath, filters, next)}
      />
    </>
  );
}
