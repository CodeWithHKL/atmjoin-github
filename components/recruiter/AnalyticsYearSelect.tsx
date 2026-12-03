"use client";

import { messages } from "@/lib/messages/en";

const text = messages.recruiter.analytics;

// A dropdown, like the super admin's metrics, so the control stays the same size however many years there are.
// Changing it reloads the page for that year; without JavaScript the "Show" button does the same.
export function AnalyticsYearSelect({ years, year }: { years: number[]; year: number | "all" }) {
  return (
    <form
      action="/recruiter/analytics"
      method="get"
      className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4"
    >
      <label
        htmlFor="year"
        className="font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)"
      >
        {text.yearLabel}
      </label>
      <select
        id="year"
        name="year"
        defaultValue={String(year)}
        onChange={(event) => event.currentTarget.form?.requestSubmit()}
        className="w-44 border border-(--line) bg-(--bg) px-3 py-1.5 text-sm font-semibold"
      >
        <option value="all">{text.allYears}</option>
        {years.map((option) => (
          <option key={option} value={String(option)}>
            {option}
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
