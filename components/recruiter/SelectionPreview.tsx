import Link from "next/link";
import { FilterChips } from "@/components/portal/FilterChips";
import { PageNav } from "@/components/portal/PageNav";
import { firstParam, type SearchParams } from "@/components/portal/search-params";
import { HeadingWithInfo } from "@/components/portal/HeadingWithInfo";
import { messages } from "@/lib/messages/en";
import { previewFinalSelection } from "@/lib/queries/selection";
import { describeBlocker } from "./blockers";
import { IntakeSearchForm } from "./IntakeSearchForm";
import { ConfirmSelectionButton } from "./SelectionActions";

const text = messages.recruiter.selection;

const DECISIONS = ["SELECTED", "REJECTED"] as const;

export async function SelectionPreview({
  intakeId,
  published,
  query,
}: {
  intakeId: string;
  published: boolean;
  query: SearchParams;
}) {
  const decision = DECISIONS.find((value) => value === firstParam(query.decision)) ?? "";
  const q = (firstParam(query.q) ?? "").trim().slice(0, 80);
  const basePath = `/recruiter/intakes/${intakeId}/selection`;
  const preview = await previewFinalSelection(intakeId, {
    decision: decision || undefined,
    q,
    page: firstParam(query.page),
  });
  if (!preview) return null;

  const hrefFor = (next: string, page: number) => {
    const search = new URLSearchParams();
    if (next) search.set("decision", next);
    if (q) search.set("q", q);
    if (page > 1) search.set("page", String(page));
    const suffix = search.toString();
    return `${basePath}${suffix ? `?${suffix}` : ""}`;
  };

  return (
    <div>
      <HeadingWithInfo topic={text.title} info={text.proposedInfo}>
        <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight">
          {text.title}
        </h2>
      </HeadingWithInfo>
      <p className="mt-2 max-w-2xl text-(--muted)">{text.intro}</p>

      {!preview.ok ? (
        <div className="mt-6 border border-(--line) p-5">
          <p className="font-semibold">{text.blockedTitle}</p>
          <ul className="mt-2 list-disc pl-5">
            {preview.blockers.map((blocker) => (
              <li key={blocker.code}>{describeBlocker(blocker)}</li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          <dl className="mt-6 grid max-w-md grid-cols-2 gap-4">
            {DECISIONS.map((value) => (
              <div key={value} className="border border-(--line) p-4">
                <dt className="text-sm text-(--muted)">
                  {text[value === "SELECTED" ? "selected" : "rejected"]}
                </dt>
                <dd className="font-(family-name:--font-rajdhani) text-3xl font-bold">
                  {preview.counts[value]}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-6">
            <FilterChips
              label="Show"
              options={[
                { id: "", label: text.all },
                { id: "SELECTED", label: text.selected },
                { id: "REJECTED", label: text.rejected },
              ]}
              activeId={decision}
              hrefFor={(next) => hrefFor(next, 1)}
            />
          </div>
          <div className="mt-6">
            <IntakeSearchForm
              basePath={basePath}
              query={q}
              filterName="decision"
              filterValue={decision}
              label={text.search}
              buttonLabel={text.searchButton}
              clearLabel={text.clearSearch}
            />
          </div>
          {preview.rows.items.length === 0 && q && (
            <p className="mt-6 text-(--muted)">{text.noMatches}</p>
          )}
          <table className="mt-6 w-full text-left">
            <thead>
              <tr className="border-b border-(--line) text-sm text-(--muted)">
                <th scope="col" className="py-2 pr-4">
                  {text.rank}
                </th>
                <th scope="col" className="py-2 pr-4">
                  Name
                </th>
                <th scope="col" className="py-2 pr-4">
                  {text.points}
                </th>
                <th scope="col" className="py-2">
                  {text.reasonLabel}
                </th>
              </tr>
            </thead>
            <tbody>
              {preview.rows.items.map((row) => (
                <tr key={row.applicationId} className="border-b border-(--line)">
                  <td className="py-3 pr-4">{row.rank ?? "-"}</td>
                  <td className="py-3 pr-4">
                    <Link
                      href={`/recruiter/intakes/${intakeId}/applicants/${row.applicationId}`}
                      className="nd-sub font-semibold"
                    >
                      {row.applicantName}
                    </Link>
                    <span className="ml-2 text-sm text-(--muted)">{row.applicationCode}</span>
                  </td>
                  <td className="py-3 pr-4">{row.totalPoints.toFixed(2)}</td>
                  <td className="py-3 text-sm text-(--muted)">
                    {row.reason ? text.reasons[row.reason] : text.selected}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <PageNav
            page={preview.rows.page}
            pageCount={preview.rows.pageCount}
            hrefFor={(page) => hrefFor(decision, page)}
          />
          {published && (
            <div className="mt-8">
              <ConfirmSelectionButton intakeId={intakeId} fingerprint={preview.fingerprint} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
