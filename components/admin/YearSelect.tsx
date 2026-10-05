"use client";

import { messages } from "@/lib/messages/en";

const text = messages.admin.metrics;

// One dropdown, so the control stays the same size however many years there are. Changing it reloads the page with
// ?year=..., and the branch choice rides along as a hidden field. Without JavaScript the "Show" button does the same.
export function YearSelect({
  years,
  selected,
  branches,
}: {
  years: number[];
  selected: number | "all";
  /** The current ?branches= value, empty for every branch. */
  branches: string;
}) {
  return (
    <form action="/admin/metrics" method="get" className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
      <label
        htmlFor="year"
        className="w-20 shrink-0 font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)"
      >
        {text.yearLabel}
      </label>
      {branches && <input type="hidden" name="branches" value={branches} />}
      <select
        id="year"
        name="year"
        defaultValue={String(selected)}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="w-44 border border-(--line) bg-(--bg) px-3 py-1.5 text-sm font-semibold"
      >
        <option value="all">{text.allYears}</option>
        {years.map((year) => (
          <option key={year} value={String(year)}>
            {year}
          </option>
        ))}
      </select>
      <noscript>
        <button type="submit" className="nd-btn-wipe font-(family-name:--font-rajdhani)">
          <span>{text.showYear}</span>
        </button>
      </noscript>
    </form>
  );
}
