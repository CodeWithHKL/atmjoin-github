import { formatDate } from "@/components/careers/intakes";
import { FilterChips } from "@/components/portal/FilterChips";
import { PageNav } from "@/components/portal/PageNav";
import { firstParam, type SearchParams } from "@/components/portal/search-params";
import { messages } from "@/lib/messages/en";
import { getSelectionSummary, listSelection } from "@/lib/queries/selection";
import { PromoteWaitlistForm } from "./PromoteWaitlistForm";
import { PromoteButton } from "./SelectionActions";

const text = messages.recruiter.selection;

export async function SelectionFinalized({
  intakeId,
  published,
  query,
}: {
  intakeId: string;
  published: boolean;
  query: SearchParams;
}) {
  const list = firstParam(query.list) === "WAITLISTED" ? "WAITLISTED" : "SELECTED";
  const [summary, result] = await Promise.all([
    getSelectionSummary(intakeId),
    listSelection(intakeId, { status: list, page: firstParam(query.page) }),
  ]);
  if (!summary || !result) return null;

  const hrefFor = (next: string, page: number) => {
    const search = new URLSearchParams();
    if (next !== "SELECTED") search.set("list", next);
    if (page > 1) search.set("page", String(page));
    const suffix = search.toString();
    return `/recruiter/intakes/${intakeId}/selection${suffix ? `?${suffix}` : ""}`;
  };

  return (
    <div>
      <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight">
        {text.summaryTitle}
      </h2>
      <dl className="mt-4 grid max-w-2xl grid-cols-2 gap-4 sm:grid-cols-4">
        {(
          [
            [text.quota, summary.quota],
            [text.held, summary.heldPlaces],
            [text.free, summary.freePlaces],
            [text.waitlistCount, summary.waitlisted],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="border border-(--line) p-4">
            <dt className="text-sm text-(--muted)">{label}</dt>
            <dd className="font-(family-name:--font-rajdhani) text-3xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6">
        <PromoteButton
          intakeId={intakeId}
          nextApplicationId={summary.nextWaitlistedId}
          disabled={!published || summary.freePlaces === 0 || !summary.nextWaitlistedId}
        />
      </div>

      <div className="mt-6">
        <PromoteWaitlistForm
          intakeId={intakeId}
          freePlaces={summary.freePlaces}
          waitlisted={summary.waitlisted}
          disabled={!published}
        />
      </div>

      <div className="mt-8">
        <FilterChips
          label="Show"
          options={[
            { id: "SELECTED", label: text.selectedTab },
            { id: "WAITLISTED", label: text.waitlistTab },
          ]}
          activeId={list}
          hrefFor={(next) => hrefFor(next, 1)}
        />
      </div>

      {result.items.length === 0 ? (
        <p className="mt-6 text-(--muted)">{text.empty}</p>
      ) : (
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
                  <span className="font-semibold">{row.applicantName}</span>
                  <span className="ml-2 text-sm text-(--muted)">{row.applicationCode}</span>
                </td>
                <td className="py-3 pr-4">
                  {row.offer ? (text.offerState[row.offer] ?? row.offer) : "-"}
                </td>
                <td className="py-3">{row.offerDeadline ? formatDate(row.offerDeadline) : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <PageNav
        page={result.page}
        pageCount={result.pageCount}
        hrefFor={(page) => hrefFor(list, page)}
      />
    </div>
  );
}
