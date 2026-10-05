import { Track } from "@/generated/prisma/enums";

/** One track, or every track. */
export type TrackSelection = Track | "all";

export const ALL_TRACKS: readonly Track[] = [Track.OFFICER, Track.ENLISTMENT, Track.SPECIALIST];

/**
 * The track picked in the `?track=` filter. Anything that is not one of the three tracks (missing, junk, a
 * stale link) means every track, so the page never shows an unexpected view.
 */
export function parseTrackSelection(raw: unknown): TrackSelection {
  const value = (Array.isArray(raw) ? raw[0] : raw)?.toString().trim();
  return ALL_TRACKS.find((track) => track === value) ?? "all";
}

/** The `?track=` value for a selection: empty for the default, so the plain URL means every track. */
export function trackParam(selection: TrackSelection): string {
  return selection === "all" ? "" : selection;
}

/** The tracks a query should include. */
export function selectedTracks(selection: TrackSelection): Track[] {
  return selection === "all" ? [...ALL_TRACKS] : [selection];
}
