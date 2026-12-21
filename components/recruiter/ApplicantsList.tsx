import Link from "next/link";
import { connection } from "next/server";
import { ApplicationStatusBadge } from "@/components/applications/ApplicationStatusBadge";
import { FilterChips } from "@/components/portal/FilterChips";
import { PageNav } from "@/components/portal/PageNav";
import { ApplicationStatus } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import { listIntakeApplicants } from "@/lib/queries/applications";
import { IntakeSearchForm } from "./IntakeSearchForm";
import { IntakeWorkspace } from "./IntakeWorkspace";

const text = messages.recruiter.applicants;

type Params = { [key: string]: string | string[] | undefined };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

const STATUS_OPTIONS = [
  { id: "", label: text.all },
  ...Object.values(ApplicationStatus).map((status) => ({ id: status, label: text.status[status] })),
];

export async function ApplicantsList({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Params>;
}) {
  await connection();
  const { id } = await params;
  const query = await searchParams;
  const status =
    Object.values(ApplicationStatus).find((value) => value === first(query.status)) ?? "";

  const q = (first(query.q) ?? "").trim().slice(0, 80);

  const hrefFor = (next: string, page: number) => {
    const search = new URLSearchParams();
    if (next) search.set("status", next);
    if (q) search.set("q", q);
    if (page > 1) search.set("page", String(page));
    const suffix = search.toString();
    return `/recruiter/intakes/${id}/applicants${suffix ? `?${suffix}` : ""}`;
  };

  return (
    <IntakeWorkspace intakeId={id} active="applicants">
      {async (intake) => {
        const result = await listIntakeApplicants(intake.id, {
          status: status || undefined,
          q,
          page: first(query.page),
        });
        if (!result) return null;
        return (
          <div>
            <p className="max-w-2xl text-(--muted)">{text.intro}</p>
            <div className="mt-4">
              <FilterChips
                label={text.statusLabel}
                options={STATUS_OPTIONS}
                activeId={status}
                hrefFor={(next) => hrefFor(next, 1)}
              />
            </div>
            <div className="mt-4">
              <IntakeSearchForm
                basePath={`/recruiter/intakes/${id}/applicants`}
                query={q}
                filterName="status"
                filterValue={status}
                label={text.search}
                buttonLabel={text.searchButton}
                clearLabel={text.clearSearch}
              />
            </div>
            {result.items.length === 0 ? (
              <p className="mt-8 text-(--muted)">{q ? text.noMatches : text.empty}</p>
            ) : (
              <ul className="mt-8 divide-y divide-(--line) border-y border-(--line)">
                {result.items.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-4"
                  >
                    <div>
                      <p>
                        <Link
                          href={`/recruiter/intakes/${intake.id}/applicants/${row.id}`}
                          className="nd-sub font-bold"
                        >
                          {row.applicantName}
                        </Link>
                      </p>
                      <p className="text-sm text-(--muted)">
                        {row.code} · {text.stage}:{" "}
                        {messages.stage[row.currentStage as keyof typeof messages.stage]}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <ApplicationStatusBadge status={row.status} />
                      <Link
                        href={`/recruiter/intakes/${intake.id}/applicants/${row.id}`}
                        aria-label={text.openLabel(row.applicantName)}
                        className="nd-sub text-sm font-semibold"
                      >
                        {text.open}
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <PageNav
              page={result.page}
              pageCount={result.pageCount}
              hrefFor={(page) => hrefFor(status, page)}
            />
          </div>
        );
      }}
    </IntakeWorkspace>
  );
}
