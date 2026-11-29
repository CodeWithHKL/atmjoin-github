import Link from "next/link";
import { formatDateTime } from "@/components/careers/intakes";
import { PageNav } from "@/components/portal/PageNav";
import { ResultCount } from "@/components/portal/ResultCount";
import { IntakeStatusBadge } from "@/components/recruiter/IntakeStatusBadge";
import { messages } from "@/lib/messages/en";
import type { Page } from "@/lib/pagination";
import type { BranchIntakeRow } from "@/lib/queries/intakes";
import { INTAKE_STAGE_FILTERS } from "@/lib/queries/intakes";
import { intakesHref, type IntakeFilters } from "./intake-filters";

const text = messages.recruiter;
const list = text.intakes;

const stageName = (stage: (typeof INTAKE_STAGE_FILTERS)[number]) =>
  stage === "FINISHED" ? list.stageFinished : messages.stage[stage];

// One row per intake: title, code, dates, places and applications, with status, timing and stage
export function StaffIntakeResults({
  basePath,
  filters,
  result,
  allBranches,
}: {
  basePath: string;
  filters: IntakeFilters;
  result: Page<BranchIntakeRow>;
  /** The super admin's list: names each intake's branch. */
  allBranches: boolean;
}) {
  return (
    <>
      <ResultCount page={result} noun={list.noun} />
      {result.items.length === 0 ? (
        <p className="mt-8 text-(--muted)">{list.empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-(--line) border-y border-(--line)">
          {result.items.map((intake) => {
            const timing =
              intake.status !== "PUBLISHED"
                ? null
                : intake.visibility === "OPEN"
                  ? list.open
                  : intake.visibility === "UPCOMING"
                    ? list.upcoming
                    : list.closed;
            return (
              <li
                key={intake.id}
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5"
              >
                <div>
                  <Link
                    href={`${basePath}/${intake.id}`}
                    className="nd-sub font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-tight"
                  >
                    {intake.title}
                  </Link>
                  <p className="mt-1 text-sm text-(--muted)">
                    {allBranches && `${messages.admin.branch[intake.branch]} · `}
                    {intake.code} · {text.track[intake.track]} · {formatDateTime(intake.opensAt)} to{" "}
                    {formatDateTime(intake.closesAt)} · {list.places(intake.quota)} ·{" "}
                    {list.applications(intake.applicationCount)}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-wider">
                  <IntakeStatusBadge status={intake.status} />
                  {timing && <span className="border border-(--line) px-2.5 py-1">{timing}</span>}
                  {intake.currentStage && (
                    <span className="border border-(--line) px-2.5 py-1">
                      {list.atStage(stageName(intake.currentStage))}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <PageNav
        page={result.page}
        pageCount={result.pageCount}
        hrefFor={(next) => intakesHref(basePath, filters, next)}
      />
    </>
  );
}
