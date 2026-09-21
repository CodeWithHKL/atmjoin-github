import { Branch } from "@/generated/prisma/enums";

export const ALL_BRANCHES: readonly Branch[] = [Branch.ARMY, Branch.NAVY, Branch.AIR_FORCE];

/**
 * The branches picked in the `?branches=ARMY,NAVY` filter, in the fixed branch order. Unknown values are
 * ignored and an empty or missing value means every branch, so a stale link never shows an empty page.
 */
export function parseBranchSelection(raw: unknown): Branch[] {
  const text = Array.isArray(raw) ? raw.join(",") : typeof raw === "string" ? raw : "";
  const wanted = new Set(text.split(",").map((part) => part.trim()));
  const picked = ALL_BRANCHES.filter((branch) => wanted.has(branch));
  return picked.length > 0 ? picked : [...ALL_BRANCHES];
}

/** The filter value for a selection: empty when every branch is selected, since that is the default. */
export function branchSelectionParam(selected: readonly Branch[]): string {
  return selected.length === ALL_BRANCHES.length ? "" : selected.join(",");
}

/**
 * What clicking a branch chip does. From the default "all branches" view it focuses on that one branch;
 * after that it adds or removes branches. Removing the last one falls back to every branch.
 */
export function pickBranch(selected: readonly Branch[], branch: Branch): Branch[] {
  return selected.length === ALL_BRANCHES.length ? [branch] : toggleBranch(selected, branch);
}

/** Toggling a branch on or off. Removing the last one falls back to every branch. */
export function toggleBranch(selected: readonly Branch[], branch: Branch): Branch[] {
  const next = selected.includes(branch) ? selected.filter((entry) => entry !== branch) : [...selected, branch];
  return parseBranchSelection(next.join(","));
}
