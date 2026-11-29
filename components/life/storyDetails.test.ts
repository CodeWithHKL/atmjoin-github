import { describe, expect, it } from "vitest";
import { STORIES } from "./stories";
import { STORY_DETAILS } from "./storyDetails";

describe("story pages", () => {
  it("every story card has the text for its own page, so no card links to a 404", () => {
    const missing = STORIES.filter((s) => !STORY_DETAILS[s.slug]).map((s) => s.slug);
    expect(missing).toEqual([]);
  });

  it("has no text for a story that does not exist", () => {
    const slugs = new Set(STORIES.map((s) => s.slug));
    expect(Object.keys(STORY_DETAILS).filter((slug) => !slugs.has(slug))).toEqual([]);
  });

  it("gives each story a unique slug", () => {
    expect(new Set(STORIES.map((s) => s.slug)).size).toBe(STORIES.length);
  });
});
