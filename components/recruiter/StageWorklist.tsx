import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { FilterChips } from "@/components/portal/FilterChips";
import { PageNav } from "@/components/portal/PageNav";
import { ResultOutcome, Stage } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import { getStageResultDetail, listStageWorklist } from "@/lib/queries/stages";
import { IntakeSearchForm } from "./IntakeSearchForm";
import { IntakeWorkspace } from "./IntakeWorkspace";
import { ResultForm } from "./ResultForm";
import { StageResultSummary } from "./StageResultSummary";

const text = messages.recruiter.stages;

type Params = { [key: string]: string | string[] | undefined };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

const OUTCOME_OPTIONS = [
  { id: "", label: text.all },
  ...Object.values(ResultOutcome).map((outcome) => ({ id: outcome, label: text.outcome[outcome] })),
];

export async function StageWorklist({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; stage: string }>;
  searchParams: Promise<Params>;
}) {
  await connection();
  const { id, stage: stageSlug } = await params;
  const query = await searchParams;
  const stage = Object.values(Stage).find((value) => value.toLowerCase() === stageSlug);
  if (!stage) notFound();
  const outcome =
    Object.values(ResultOutcome).find((value) => value === first(query.outcome)) ?? "";

  const q = (first(query.q) ?? "").trim().slice(0, 80);

  const hrefFor = (next: string, page: number) => {
    const search = new URLSearchParams();
    if (next) search.set("outcome", next);
    if (q) search.set("q", q);
    if (page > 1) search.set("page", String(page));
    const suffix = search.toString();
    return `/recruiter/intakes/${id}/stages/${stageSlug}${suffix ? `?${suffix}` : ""}`;
  };

  return (
    <IntakeWorkspace
      intakeId={id}
      active="stages"
      trail={[
        { label: text.title, href: `/recruiter/intakes/${id}/stages` },
        { label: messages.stage[stage] },
      ]}
    >
      {async (intake) => {
        const result = await listStageWorklist(intake.id, stage, {
          outcome: outcome || undefined,
          q,
          page: first(query.page),
        });
        if (!result) notFound();
        // One detail per row on this page, so the form can show what was entered before
        const details = await Promise.all(
          result.items.map((row) => getStageResultDetail(row.applicationId, stage)),
        );

        return (
          <div>
            <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight">
              {text.worklistTitle(messages.stage[stage])}
            </h2>
            <div className="mt-4">
              <FilterChips
                label={text.filterOutcome}
                options={OUTCOME_OPTIONS}
                activeId={outcome}
                hrefFor={(next) => hrefFor(next, 1)}
              />
            </div>
            <div className="mt-4">
              <IntakeSearchForm
                basePath={`/recruiter/intakes/${id}/stages/${stageSlug}`}
                query={q}
                filterName="outcome"
                filterValue={outcome}
                label={text.search}
                buttonLabel={text.searchButton}
                clearLabel={text.clearSearch}
              />
            </div>

            {result.items.length === 0 ? (
              <p className="mt-8 text-(--muted)">{q ? text.noMatches : text.emptyWorklist}</p>
            ) : (
              <ul className="mt-8 space-y-4">
                {result.items.map((row, index) => (
                  <li key={row.applicationId} className="border border-(--line)">
                    <details>
                      <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 p-5">
                        <span>
                          <span className="font-bold">{row.applicantName}</span>
                          <span className="ml-3 text-sm text-(--muted)">{row.applicationCode}</span>
                        </span>
                        <span className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider">
                          {stage === "VERIFICATION" && (
                            <span className="font-normal normal-case tracking-normal text-(--muted)">
                              {row.missingDocuments.length > 0
                                ? text.missingDocuments(row.missingDocuments.length)
                                : text.documentsComplete}
                            </span>
                          )}
                          <span className="border border-(--line) px-2.5 py-1">
                            {text.outcome[row.outcome]}
                          </span>
                          {row.locked && (
                            <span className="border border-(--line) px-2.5 py-1">
                              {text.locked}
                            </span>
                          )}
                        </span>
                      </summary>
                      <div className="border-t border-(--line) p-5">
                        {row.remark && <p className="mb-4 text-sm text-(--muted)">{row.remark}</p>}
                        {stage === "VERIFICATION" && (
                          <p className="mb-4 text-sm">
                            <Link
                              href={`/recruiter/intakes/${intake.id}/applicants/${row.applicationId}`}
                              className="nd-sub font-semibold"
                            >
                              {messages.recruiter.applicants.open}
                            </Link>
                          </p>
                        )}
                        {row.locked ? (
                          <div className="space-y-3">
                            <p className="text-sm font-semibold">{text.locked}</p>
                            <StageResultSummary stage={stage} detail={details[index]} />
                          </div>
                        ) : (
                          <ResultForm
                            applicationId={row.applicationId}
                            stage={stage}
                            detail={details[index]}
                          />
                        )}
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            )}
            <PageNav
              page={result.page}
              pageCount={result.pageCount}
              hrefFor={(page) => hrefFor(outcome, page)}
            />
          </div>
        );
      }}
    </IntakeWorkspace>
  );
}
