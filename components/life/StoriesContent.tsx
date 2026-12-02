import Link from "next/link";
import { NeedHelp } from "@/components/site/NeedHelp";
import { ApplyStrip } from "@/components/eligibility/ApplyStrip";
import { StoryCard } from "@/components/life/StoryCard";
import { StoryFilters } from "@/components/life/StoryFilters";
import type { StoryQuery } from "@/components/life/StoryFilters";
import { STORIES } from "@/components/life/stories";
import { BRANCHES } from "@/components/branches/data";
import { RevealHeading } from "@/components/site/RevealHeading";

type Params = { [key: string]: string | string[] | undefined };

// First value of a query key, kept only if it is one of the allowed ids (unknown values are ignored)
const pick = (params: Params, key: string, allowed: string[]) => {
  const raw = params[key];
  const v = Array.isArray(raw) ? raw[0] : raw;
  return v && allowed.includes(v) ? v : undefined;
};

export async function StoriesContent({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const query: StoryQuery = {
    branch: pick(
      params,
      "branch",
      BRANCHES.map((b) => b.slug),
    ),
  };

  const shown = STORIES.filter((s) => !query.branch || s.branch === query.branch);
  const filtered = Boolean(query.branch);

  return (
    <>
      <section className="border-b border-(--band-edge) bg-(--band) px-6 py-16 text-(--on-dark) sm:px-8 sm:py-20 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <nav aria-label="Breadcrumb" className="text-sm text-(--on-dark)/70">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="nd-sub hover:text-(--on-dark)">
                  Home
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link href="/life-in-atm" className="nd-sub hover:text-(--on-dark)">
                  Life in ATM
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-(--on-dark)">
                People stories
              </li>
            </ol>
          </nav>
          <RevealHeading
            as="h1"
            className="mt-6 font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl"
            text="People stories"
          />
          <p className="mt-4 max-w-2xl text-base text-(--on-dark)/80 sm:text-lg">
            Real people, real careers. Meet the people who serve, and see what your own career could
            look like.
          </p>
        </div>
      </section>

      <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
        <div className="mx-auto max-w-7xl">
          <StoryFilters query={query} />

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-(--line) pt-6">
            <p className="font-semibold" aria-live="polite">
              {`${shown.length} ${shown.length === 1 ? "story" : "stories"}`}
            </p>
            {filtered && (
              <Link href="/life-in-atm/stories" className="nd-sub text-sm font-semibold">
                Clear filters
              </Link>
            )}
          </div>

          {shown.length > 0 ? (
            <ul className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {shown.map((s) => (
                <StoryCard key={s.slug} story={s} poster />
              ))}
            </ul>
          ) : (
            <div className="mt-6 border border-(--line) bg-(--sub) px-6 py-14 text-center">
              <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight">
                No stories match these filters
              </h2>
              <p className="mx-auto mt-2 max-w-md text-(--muted)">
                Try removing a filter to see more people.
              </p>
              <Link
                href="/life-in-atm/stories"
                className="nd-btn-wipe nd-btn-solid mt-6 inline-flex items-center font-(family-name:--font-rajdhani) sm:px-8"
              >
                <span>Clear filters</span>
              </Link>
            </div>
          )}
        </div>
      </section>

      <ApplyStrip />
      <NeedHelp />
    </>
  );
}
