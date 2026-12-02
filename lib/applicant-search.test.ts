import { describe, expect, it } from "vitest";
import { intakeSearchWhere, parseApplicantSearch } from "@/lib/applicant-search";

describe("parseApplicantSearch", () => {
  it("finds nothing to search in an empty box", () => {
    expect(parseApplicantSearch(undefined)).toBeNull();
    expect(parseApplicantSearch("   ")).toBeNull();
  });

  it("reads an application code in any case", () => {
    expect(parseApplicantSearch(" app-army-2026-0007 ")).toEqual({ by: "code", value: "APP-ARMY-2026-0007" });
  });

  it("reads a whole IC number with or without dashes and spaces", () => {
    expect(parseApplicantSearch("030615-14-1234")).toEqual({ by: "ic", value: "030615141234" });
    expect(parseApplicantSearch("030615 14 1234")).toEqual({ by: "ic", value: "030615141234" });
    expect(parseApplicantSearch("030615141234")).toEqual({ by: "ic", value: "030615141234" });
  });

  it("reads anything with an @ as part of an email, in lower case", () => {
    expect(parseApplicantSearch("Siti@Example")).toEqual({ by: "email", value: "siti@example" });
    expect(parseApplicantSearch("@gmail.com")).toEqual({ by: "email", value: "@gmail.com" });
  });

  it("treats anything else, part of an IC number included, as a name", () => {
    expect(parseApplicantSearch("Siti")).toEqual({ by: "name", value: "Siti" });
    expect(parseApplicantSearch("030615")).toEqual({ by: "name", value: "030615" });
  });
});

describe("intakeSearchWhere", () => {
  it("adds no condition for an empty box", () => {
    expect(intakeSearchWhere(undefined)).toEqual({});
    expect(intakeSearchWhere("  ")).toEqual({});
  });

  it("matches part of a name or a code, ignoring case", () => {
    expect(intakeSearchWhere(" hafiz ")).toEqual({
      OR: [
        { fullNameAtApply: { contains: "hafiz", mode: "insensitive" } },
        { code: { contains: "hafiz", mode: "insensitive" } },
      ],
    });
  });

  it("never searches IC number or email", () => {
    expect(JSON.stringify(intakeSearchWhere("030615141234"))).not.toMatch(/ic|email/i);
  });
});
