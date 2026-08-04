"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { BenefitsNav } from "../life/BenefitsNav";
import { FaqGroup } from "./FaqGroup";
import { filterFaqGroups } from "./faq";
import type { FaqGroupData } from "./faq";

// Search box plus the topic list and questions. Filters as you type; with no query it shows everything, closed.
export function FaqSearch({ groups }: { groups: FaqGroupData[] }) {
  const [query, setQuery] = useState("");
  const searching = query.trim().length > 0;
  const shown = filterFaqGroups(groups, query);
  const count = shown.reduce((n, g) => n + g.items.length, 0);

  return (
    <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[16rem_1fr] lg:gap-16">
      {shown.length > 0 ? (
        <BenefitsNav items={shown.map((g) => ({ id: g.id, title: g.title }))} />
      ) : (
        <div aria-hidden />
      )}

      <div className="min-w-0">
        <div className="mb-8">
          <label
            htmlFor="faq-search"
            className="block font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)"
          >
            Search the FAQ
          </label>
          <div className="relative mt-2">
            <Search
              size={20}
              aria-hidden
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-(--muted)"
            />
            <input
              id="faq-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") setQuery("");
              }}
              placeholder="Search questions, for example medical or age"
              autoComplete="off"
              className="w-full border border-(--line) bg-(--bg) py-3.5 pl-12 pr-12 text-base outline-none transition-colors placeholder:text-(--muted) focus:border-(--fg) [&::-webkit-search-cancel-button]:hidden"
            />
            {searching && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center hover:bg-(--sub)"
              >
                <X size={18} aria-hidden />
              </button>
            )}
          </div>
          <p className="mt-3 min-h-6 text-sm text-(--muted)" aria-live="polite">
            {searching
              ? `${count} ${count === 1 ? "question matches" : "questions match"} “${query.trim()}”`
              : ""}
          </p>
        </div>

        {shown.length > 0 ? (
          shown.map((g) => <FaqGroup key={g.id} group={g} openAll={searching} />)
        ) : (
          <div className="border border-(--line) bg-(--sub) px-6 py-12 text-center">
            <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight">
              No questions match
            </h2>
            <p className="mx-auto mt-2 max-w-md text-(--muted)">
              Try different words, or{" "}
              <Link href="/guide/contact" className="nd-sub font-semibold text-(--fg)">
                contact us
              </Link>
              .
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="nd-btn-wipe mt-6 inline-flex items-center font-(family-name:--font-rajdhani) sm:px-8"
            >
              <span>Clear search</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
