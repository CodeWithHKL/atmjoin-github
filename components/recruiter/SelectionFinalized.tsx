import Link from "next/link";
import { formatDate } from "@/components/careers/intakes";
import { PageNav } from "@/components/portal/PageNav";
import { firstParam, type SearchParams } from "@/components/portal/search-params";
import { HeadingWithInfo } from "@/components/portal/HeadingWithInfo";
import { messages } from "@/lib/messages/en";
import { getSelectionSummary, listSelection } from "@/lib/queries/selection";
import { IntakeSearchForm } from "./IntakeSearchForm";

const text = messages.recruiter.selection;

export async function SelectionFinalized({
  intakeId,
  query,
}: {
  intakeId: string;
  query: SearchParams;
}) {
  const q = (firstParam(query.q) ?? "").trim().slice(0, 80);
  const basePath = `/recruiter/intakes/${intakeId}/selection`;
  const [summary, result] = await Promise.all([
    getSelectionSummary(intakeId),
    listSelection(intakeId, { q, page: firstParam(query.page) }),
  ]);
  if (!summary || !result) return null;

  const hrefFor = (page: number) => {
    const search = new URLSearchParams();
    if (q) search.set("q", q);
    if (page > 1) search.set("page", String(page));
    const suffix = search.toString();
    return `${basePath}${suffix ? `?${suffix}` : ""}`;
  };

  return (
    <div>
      <HeadingWithInfo topic={text.summaryTitle} info={text.freeInfo}>
        <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight">
          {text.summaryTitle}
        </h2>
      </HeadingWithInfo>
      <dl className="mt-4 grid max-w-xl grid-cols-3 gap-4">
        {(
          [
            [text.quota, summary.quota],
            [text.held, summary.heldPlaces],
            [text.free, summary.freePlaces],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="border border-(--line) p-4">
            <dt className="text-sm text-(--muted)">{label}</dt>
            <dd className="font-(family-name:--font-rajdhani) text-3xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8">
        <HeadingWithInfo topic={text.selectedTab} info={text.proposedInfo}>
          <h3 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
            {text.selectedTab}
          </h3>
        </HeadingWithInfo>
      </div>

      <div className="mt-6">
        <IntakeSearchForm
          basePath={basePath}
          query={q}
          filterName="decision"
          filterValue=""
          label={text.search}
          buttonLabel={text.searchButton}
          clearLabel={text.clearSearch}
        />
      </div>

      {result.items.length === 0 ? (
        <p className="mt-6 text-(--muted)">{q ? text.noMatches : text.empty}</p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left">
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
                <th scope="col" className="py-2 pr-4">
                  {text.offer}
                </th>
                <th scope="col" className="py-2">
                  {text.offerDeadline}
                </th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((row) => (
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
                  <td className="py-3 pr-4">{row.totalPoints?.toFixed(2) ?? "-"}</td>
                  <td className="py-3 pr-4">
                    {row.offer ? (text.offerState[row.offer] ?? row.offer) : "-"}
                  </td>
                  <td className="py-3">
                    {row.offerDeadline ? formatDate(row.offerDeadline) : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <PageNav page={result.page} pageCount={result.pageCount} hrefFor={hrefFor} />
    </div>
  );
}
