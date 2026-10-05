"use client";

import { messages } from "@/lib/messages/en";
import { ALL_TRACKS, type TrackSelection } from "@/lib/track-selection";

const text = messages.admin.metrics;

const selectClass = "w-44 border border-(--line) bg-(--bg) px-3 py-1.5 text-sm font-semibold";
const labelClass =
  "font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)";

// Year and track are dropdowns, so the controls stay the same size however many years there are. They share one
// form, so changing either reloads the page with both values (and the branch choice as a hidden field). Without
// JavaScript the "Show" button does the same.
export function MetricsSelects({
  years,
  year,
  track,
  branches,
}: {
  years: number[];
  year: number | "all";
  track: TrackSelection;
  /** The current ?branches= value, empty for every branch. */
  branches: string;
}) {
  return (
    <form action="/admin/metrics" method="get" className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-8">
      {branches && <input type="hidden" name="branches" value={branches} />}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <label htmlFor="year" className={`${labelClass} sm:w-20 sm:shrink-0`}>
          {text.yearLabel}
        </label>
        <select
          id="year"
          name="year"
          defaultValue={String(year)}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
          className={selectClass}
        >
          <option value="all">{text.allYears}</option>
          {years.map((option) => (
            <option key={option} value={String(option)}>
              {option}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <label htmlFor="track" className={labelClass}>
          {text.trackLabel}
        </label>
        <select
          id="track"
          name="track"
          defaultValue={track}
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
          className={selectClass}
        >
          <option value="all">{text.allTracks}</option>
          {ALL_TRACKS.map((option) => (
            <option key={option} value={option}>
              {messages.recruiter.track[option]}
            </option>
          ))}
        </select>
      </div>
      <noscript>
        <button type="submit" className="nd-btn-wipe font-(family-name:--font-rajdhani)">
          <span>{text.showYear}</span>
        </button>
      </noscript>
    </form>
  );
}
