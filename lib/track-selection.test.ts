import { describe, expect, it } from "vitest";
import { ALL_TRACKS, parseTrackSelection, selectedTracks, trackParam } from "@/lib/track-selection";

describe("parseTrackSelection", () => {
  it("defaults to every track", () => {
    expect(parseTrackSelection(undefined)).toBe("all");
    expect(parseTrackSelection("")).toBe("all");
    expect(parseTrackSelection("all")).toBe("all");
  });
  it("takes any of the three tracks", () => {
    expect(parseTrackSelection("OFFICER")).toBe("OFFICER");
    expect(parseTrackSelection("ENLISTMENT")).toBe("ENLISTMENT");
    expect(parseTrackSelection("SPECIALIST")).toBe("SPECIALIST");
    expect(parseTrackSelection(["SPECIALIST", "OFFICER"])).toBe("SPECIALIST");
  });
  it("falls back to every track for junk and wrong case", () => {
    for (const junk of ["officer", "PILOT", "OFFICER,ENLISTMENT", "1"]) {
      expect(parseTrackSelection(junk)).toBe("all");
    }
  });
});

describe("trackParam", () => {
  it("is empty only for the default", () => {
    expect(trackParam("all")).toBe("");
    expect(trackParam("OFFICER")).toBe("OFFICER");
  });
});

describe("selectedTracks", () => {
  it("lists every track, or just the chosen one", () => {
    expect(selectedTracks("all")).toEqual([...ALL_TRACKS]);
    expect(selectedTracks("ENLISTMENT")).toEqual(["ENLISTMENT"]);
  });
});
