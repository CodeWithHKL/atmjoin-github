import { describe, expect, it } from "vitest";
import { branchSelectionParam, parseBranchSelection, pickBranch, toggleBranch } from "@/lib/branch-selection";

describe("parseBranchSelection", () => {
  it("defaults to every branch", () => {
    expect(parseBranchSelection(undefined)).toEqual(["ARMY", "NAVY", "AIR_FORCE"]);
    expect(parseBranchSelection("")).toEqual(["ARMY", "NAVY", "AIR_FORCE"]);
  });
  it("keeps the fixed branch order and ignores duplicates and junk", () => {
    expect(parseBranchSelection("NAVY,ARMY,NAVY")).toEqual(["ARMY", "NAVY"]);
    expect(parseBranchSelection("NAVY,SPACE_FORCE")).toEqual(["NAVY"]);
  });
  it("falls back to every branch when nothing valid is left", () => {
    expect(parseBranchSelection("SPACE_FORCE")).toEqual(["ARMY", "NAVY", "AIR_FORCE"]);
  });
  it("takes a repeated query parameter as a list", () => {
    expect(parseBranchSelection(["ARMY", "AIR_FORCE"])).toEqual(["ARMY", "AIR_FORCE"]);
  });
});

describe("toggleBranch", () => {
  it("removes and adds a branch", () => {
    expect(toggleBranch(["ARMY", "NAVY", "AIR_FORCE"], "NAVY")).toEqual(["ARMY", "AIR_FORCE"]);
    expect(toggleBranch(["ARMY"], "AIR_FORCE")).toEqual(["ARMY", "AIR_FORCE"]);
  });
  it("never ends up with nothing selected", () => {
    expect(toggleBranch(["ARMY"], "ARMY")).toEqual(["ARMY", "NAVY", "AIR_FORCE"]);
  });
});

describe("branchSelectionParam", () => {
  it("is empty for the default selection", () => {
    expect(branchSelectionParam(["ARMY", "NAVY", "AIR_FORCE"])).toBe("");
    expect(branchSelectionParam(["ARMY", "NAVY"])).toBe("ARMY,NAVY");
  });
});

describe("pickBranch", () => {
  it("focuses on one branch from the all-branches view", () => {
    expect(pickBranch(["ARMY", "NAVY", "AIR_FORCE"], "NAVY")).toEqual(["NAVY"]);
  });
  it("adds and removes once a subset is chosen", () => {
    expect(pickBranch(["NAVY"], "ARMY")).toEqual(["ARMY", "NAVY"]);
    expect(pickBranch(["ARMY", "NAVY"], "NAVY")).toEqual(["ARMY"]);
    expect(pickBranch(["NAVY"], "NAVY")).toEqual(["ARMY", "NAVY", "AIR_FORCE"]);
  });
});
