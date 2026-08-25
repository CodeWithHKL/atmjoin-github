import { connection } from "next/server";
import Link from "next/link";
import { IntakeCard } from "@/components/careers/IntakeCard";
import { IntakePagination } from "@/components/careers/IntakePagination";
import { IntakeFilters } from "@/components/careers/IntakeFilters";
import type { IntakeQuery } from "@/components/careers/IntakeFilters";
import { BRANCH_FROM_SLUG, TRACK_FROM_ID, toIntake } from "@/components/careers/intakes";
import { BRANCHES } from "@/components/branches/data";
import { TRACKS } from "@/components/careers/tracks";
import { malaysiaToday } from "@/lib/clock";
import { listAppliedIntakeIds } from "@/lib/queries/intake-detail";
import { listPublicIntakes } from "@/lib/queries/intakes";

type Params = { [key: string]: string | string[] | undefined };

// First value of a query key, kept only if it is one of the allowed ids (unknown values are ignored)
const pick = (params: Params, key: string, allowed: string[]) => {
  const raw = params[key];
  const v = Array.isArray(raw) ? raw[0] : raw;
  return v && allowed.includes(v) ? v : undefined;
};

// Cards per page
const PAGE_SIZE = 12;

// Filtering, ordering (closing soonest first) and paging happen in the database query
export async function IntakeResults({ searchParams }: { searchParams: Promise<Params> }) {
  // Filters come from the URL and dates from today, so this is read at request time
  await connection();
  const params = await searchParams;
  const query: IntakeQuery = {
    branch: pick(
      params,
      "branch",
      BRANCHES.map((b) => b.slug),
    ),
    track: pick(
      params,
      "track",
      TRACKS.map((t) => t.id),
    ),
    status: pick(params, "status", ["open", "soon", "closed"]),
  };

  const filtered = Object.values(query).some(Boolean);

  // ?page is clamped by the query schema; a page past the end is re-read as the last page
  const requested = Array.isArray(params.page) ? params.page[0] : params.page;
  const filters = {
    branch: query.branch && BRANCH_FROM_SLUG[query.branch as keyof typeof BRANCH_FROM_SLUG],
    track: query.track && TRACK_FROM_ID[query.track as keyof typeof TRACK_FROM_ID],
    status: query.status,
  };
  let result = await listPublicIntakes({ ...filters, page: requested }, PAGE_SIZE);
  if (result.page > result.pageCount) {
    result = await listPublicIntakes({ ...filters, page: result.pageCount }, PAGE_SIZE);
  }
  const today = malaysiaToday();
  const { total, page, pageCount: pages } = result;
  const applied = await listAppliedIntakeIds(result.items.map((card) => card.id));
  const visible = result.items.map((card) => toIntake(card, today, applied.has(card.id)));

  return (
    <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
      <div className="mx-auto max-w-7xl">
        <IntakeFilters query={query} />

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-(--line) pt-6">
          <p className="font-semibold" aria-live="polite">
            {`${total} ${total === 1 ? "intake" : "intakes"}`}
            {pages > 1 && (
              <span className="font-normal text-(--muted)">{` · Page ${page} of ${pages}`}</span>
            )}
          </p>
          {filtered && (
            <Link href="/careers/intakes" className="nd-sub text-sm font-semibold">
              Clear filters
            </Link>
          )}
        </div>

        {total > 0 ? (
          <ul className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {visible.map((i) => (
              <IntakeCard key={i.slug} intake={i} />
            ))}
          </ul>
        ) : (
          <div className="mt-6 border border-(--line) bg-(--sub) px-6 py-14 text-center">
            <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight">
              No intakes match these filters
            </h2>
            <p className="mx-auto mt-2 max-w-md text-(--muted)">
              Try removing a filter, or check back soon: new intakes are added through the year.
            </p>
            <Link
              href="/careers/intakes"
              className="nd-btn-wipe nd-btn-solid mt-6 inline-flex items-center font-(family-name:--font-rajdhani) sm:px-8"
            >
              <span>Clear filters</span>
            </Link>
          </div>
        )}

        <IntakePagination query={query} page={page} pages={pages} />

        <p className="mt-8 text-sm text-(--muted)">
          Intakes close when their dates end. Check back for the next one.
        </p>
      </div>
    </section>
  );
}
