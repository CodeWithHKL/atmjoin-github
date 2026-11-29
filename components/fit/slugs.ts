import type { Branch, Track } from "@/generated/prisma/enums";

// URL slugs used by the branch pages, eligibility pages and intake filters. Records keep every value covered.
const BRANCH_SLUGS: Record<Branch, "army" | "navy" | "air-force"> = {
  ARMY: "army",
  NAVY: "navy",
  AIR_FORCE: "air-force",
};

const TRACK_SLUGS: Record<Track, "officer" | "enlistment" | "specialist"> = {
  OFFICER: "officer",
  ENLISTMENT: "enlistment",
  SPECIALIST: "specialist",
};

export const branchSlug = (branch: Branch) => BRANCH_SLUGS[branch];
export const trackSlug = (track: Track) => TRACK_SLUGS[track];
