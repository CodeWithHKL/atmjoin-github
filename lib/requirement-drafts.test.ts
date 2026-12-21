import { describe, expect, it } from "vitest";
import { draftErrors, draftToValue, isDraftEmpty, valueToDraft } from "@/lib/requirement-drafts";
import { INFO_ITEMS } from "@/lib/requirements";

describe("requirement drafts", () => {
  it("starts every item blank, and a blank draft counts as empty", () => {
    for (const item of INFO_ITEMS) {
      const draft = valueToDraft(item, null);
      expect(draft.item).toBe(item);
      expect(isDraftEmpty(draft)).toBe(true);
    }
  });

  it("builds the same draft each time, so the server and the browser agree on field ids", () => {
    for (const item of INFO_ITEMS) expect(valueToDraft(item, null)).toEqual(valueToDraft(item, null));
  });

  it("round-trips a saved value through the form", () => {
    const value = { year: 2021, subjects: [{ subject: "Sejarah", grade: "A" }, { subject: "Matematik", grade: "B+" }] };
    const draft = valueToDraft("SPM_RESULTS", value);
    expect(draft).toEqual({
      item: "SPM_RESULTS",
      year: "2021",
      subjects: [
        { key: "row-1", subject: "Sejarah", grade: "A" },
        { key: "row-2", subject: "Matematik", grade: "B+" },
      ],
    });
    expect(draftToValue(draft)).toEqual(value);
    expect(draftErrors(draft)).toEqual([]);
  });

  it("drops the spare empty row of a list", () => {
    const draft = valueToDraft("SPORTS_COCURRICULAR", null);
    if (draft.item !== "SPORTS_COCURRICULAR") throw new Error("wrong item");
    draft.activities.push({ key: "x", activity: "Kadet Polis", level: "STATE" });
    expect(draftToValue(draft)).toEqual({ activities: [{ activity: "Kadet Polis", level: "STATE" }] });
  });

  it("names the fields that fail, for messages under each", () => {
    const draft = { item: "NEXT_OF_KIN" as const, name: "A", relationship: "PARENT", phone: "abc" };
    expect(draftErrors(draft).sort()).toEqual(["name", "phone"]);
    expect(draftErrors({ item: "FIELD_OF_STUDY", field: "Law", institution: "UM", graduationYear: "" })).toEqual(["graduationYear"]);
  });

  it("never pre-ticks the truthful confirmation, and asks for details of a yes", () => {
    const saved = { criminalRecord: false, drugInvolvement: false, bankruptcy: false, chronicIllness: true, details: "Asthma", truthful: true };
    const draft = valueToDraft("DECLARATIONS", saved);
    expect(draft).toMatchObject({ chronicIllness: true, details: "Asthma", truthful: false });
    expect(draftErrors(draft)).toEqual(["truthful"]);
    expect(draftErrors({ ...draft, truthful: true, details: " " } as typeof draft)).toEqual(["details"]);
  });

  it("ignores a saved value that no longer fits the item", () => {
    expect(valueToDraft("MARITAL_STATUS", { status: "ENGAGED" })).toEqual({ item: "MARITAL_STATUS", status: "" });
  });
});
