import Link from "next/link";
import { connection } from "next/server";
import { FilterChips } from "@/components/portal/FilterChips";
import { PageNav } from "@/components/portal/PageNav";
import { PortalPage } from "@/components/portal/PortalPage";
import { ApplicationStatus } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import { getMyActiveApplicationCount, listMyApplications } from "@/lib/queries/applications";
import { getMyProgress } from "@/lib/queries/stages";
import { ApplicationCard } from "./ApplicationCard";

const text = messages.applications;

type Params = { [key: string]: string | string[] | undefined };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

const STATUS_OPTIONS = [
  { id: "", label: text.filterAll },
  ...Object.values(ApplicationStatus).map((status) => ({ id: status, label: text.status[status] })),
];

const hrefFor = (status: string, page: number) => {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/applications?${query}` : "/applications";
};

export async function ApplicationsContent({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  const params = await searchParams;
  const status =
    Object.values(ApplicationStatus).find((value) => value === first(params.status)) ?? "";

  return (
    <PortalPage title={text.title} info={text.info} notApplicant={messages.notApplicant}>
      <ApplicationList status={status} page={first(params.page)} />
    </PortalPage>
  );
}

// Split out so the applicant check in PortalPage runs before any applicant-only query
async function ApplicationList({ status, page }: { status: string; page: string | undefined }) {
  const [result, activeCount] = await Promise.all([
    listMyApplications({ status: status || undefined, page }),
    getMyActiveApplicationCount(),
  ]);
  const progress = await Promise.all(result.items.map((row) => getMyProgress(row.id)));
  const cards = result.items.flatMap((row, index) => {
    const entry = progress[index];
    return entry ? [{ row, progress: entry }] : [];
  });

  return (
    <>
      <p className="mb-6 font-semibold">{text.activeUsed(activeCount)}</p>
      <FilterChips
        label="Status"
        options={STATUS_OPTIONS}
        activeId={status}
        hrefFor={(id) => hrefFor(id, 1)}
      />
      {cards.length > 0 ? (
        <ul className="mt-8 space-y-6">
          {cards.map(({ row, progress: entry }) => (
            <ApplicationCard key={row.id} row={row} progress={entry} />
          ))}
        </ul>
      ) : (
        <div className="mt-8 border border-(--line) bg-(--sub) px-6 py-14 text-center">
          <p className="text-(--muted)">
            {status ? text.emptyFiltered(text.status[status as ApplicationStatus]) : text.empty}
          </p>
          <Link
            href={status ? "/applications" : "/careers/intakes"}
            className="nd-btn-wipe nd-btn-solid mt-6 inline-flex items-center font-(family-name:--font-rajdhani) sm:px-8"
          >
            <span>{status ? text.showAll : text.browse}</span>
          </Link>
        </div>
      )}
      <PageNav
        page={result.page}
        pageCount={result.pageCount}
        hrefFor={(page) => hrefFor(status, page)}
      />
    </>
  );
}
