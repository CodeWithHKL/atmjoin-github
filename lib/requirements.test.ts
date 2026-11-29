import { describe, expect, it } from "vitest";
import {
  INFO_ITEM_SCHEMAS,
  isDocumentItem,
  isSensitiveItem,
  requirementsInputSchema,
  requirementsLocked,
  resolveSubmission,
  sameRequirements,
  type SubmissionInput,
} from "@/lib/requirements";

const nextOfKin = { name: "Siti Aminah", relationship: "PARENT", phone: "012-345 6789" };
const marital = { status: "SINGLE" };

function input(overrides: Partial<SubmissionInput> = {}): SubmissionInput {
  return {
    requirements: [
      { item: "NEXT_OF_KIN", required: true },
      { item: "MARITAL_STATUS", required: false },
      { item: "DOC_SPM_CERTIFICATE", required: true },
    ],
    submitted: {},
    profileAnswers: {},
    documentIds: { SPM_CERTIFICATE: "doc-spm" },
    ...overrides,
  };
}

describe("catalogue", () => {
  it("tells document items from information items", () => {
    expect(isDocumentItem("DOC_TRANSCRIPT")).toBe(true);
    expect(isDocumentItem("NEXT_OF_KIN")).toBe(false);
  });

  it("marks next of kin and declarations as sensitive", () => {
    expect(isSensitiveItem("NEXT_OF_KIN")).toBe(true);
    expect(isSensitiveItem("DECLARATIONS")).toBe(true);
    expect(isSensitiveItem("MARITAL_STATUS")).toBe(false);
  });

  it("requires an explanation for any 'yes' declaration and the truthful confirmation", () => {
    const base = { criminalRecord: false, drugInvolvement: false, bankruptcy: false, chronicIllness: false, details: null, truthful: true };
    expect(INFO_ITEM_SCHEMAS.DECLARATIONS.safeParse(base).success).toBe(true);
    expect(INFO_ITEM_SCHEMAS.DECLARATIONS.safeParse({ ...base, chronicIllness: true }).success).toBe(false);
    expect(INFO_ITEM_SCHEMAS.DECLARATIONS.safeParse({ ...base, chronicIllness: true, details: "Asthma, controlled" }).success).toBe(true);
    expect(INFO_ITEM_SCHEMAS.DECLARATIONS.safeParse({ ...base, truthful: false }).success).toBe(false);
  });

  it("rejects repeated SPM subjects regardless of case", () => {
    const result = INFO_ITEM_SCHEMAS.SPM_RESULTS.safeParse({
      year: 2020,
      subjects: [
        { subject: "Sejarah", grade: "A" },
        { subject: "sejarah", grade: "B" },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("rejects the same activity twice", () => {
    const result = INFO_ITEM_SCHEMAS.SPORTS_COCURRICULAR.safeParse({
      activities: [
        { activity: "Kadet Polis", level: "STATE" },
        { activity: "kadet polis", level: "NATIONAL" },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("rejects a requirement list that names an item twice", () => {
    expect(
      requirementsInputSchema.safeParse([
        { item: "NEXT_OF_KIN", required: true },
        { item: "NEXT_OF_KIN", required: false },
      ]).success,
    ).toBe(false);
  });

  it("compares requirement lists regardless of order", () => {
    const a = [
      { item: "NEXT_OF_KIN" as const, required: true },
      { item: "DOC_TRANSCRIPT" as const, required: false },
    ];
    expect(sameRequirements(a, [...a].reverse())).toBe(true);
    expect(sameRequirements(a, [{ ...a[0], required: false }, a[1]])).toBe(false);
  });
});

describe("requirementsLocked", () => {
  it("locks once any application exists or the intake is completed", () => {
    expect(requirementsLocked({ status: "DRAFT", applicationCount: 0 })).toBe(false);
    expect(requirementsLocked({ status: "PUBLISHED", applicationCount: 0 })).toBe(false);
    expect(requirementsLocked({ status: "PUBLISHED", applicationCount: 1 })).toBe(true);
    expect(requirementsLocked({ status: "COMPLETED", applicationCount: 0 })).toBe(true);
  });
});

describe("resolveSubmission", () => {
  it("accepts submitted answers and links the current documents", () => {
    const result = resolveSubmission(input({ submitted: { NEXT_OF_KIN: nextOfKin, MARITAL_STATUS: marital } }));
    expect(result).toEqual({
      ok: true,
      answers: [
        { item: "NEXT_OF_KIN", value: nextOfKin },
        { item: "MARITAL_STATUS", value: marital },
      ],
      documents: [{ item: "DOC_SPM_CERTIFICATE", documentId: "doc-spm" }],
      writeBack: ["NEXT_OF_KIN", "MARITAL_STATUS"],
    });
  });

  it("falls back to the profile for items the form did not send, without writing them back", () => {
    const result = resolveSubmission(input({ profileAnswers: { NEXT_OF_KIN: nextOfKin } }));
    expect(result).toMatchObject({ ok: true, answers: [{ item: "NEXT_OF_KIN", value: nextOfKin }], writeBack: [] });
  });

  it("does not write back a value equal to the profile's", () => {
    const result = resolveSubmission(
      input({ submitted: { NEXT_OF_KIN: { ...nextOfKin, name: "  Siti Aminah " } }, profileAnswers: { NEXT_OF_KIN: nextOfKin } }),
    );
    expect(result).toMatchObject({ ok: true, writeBack: [] });
  });

  it("lets null leave an optional item blank even when the profile has it", () => {
    const result = resolveSubmission(
      input({ submitted: { NEXT_OF_KIN: nextOfKin, MARITAL_STATUS: null }, profileAnswers: { MARITAL_STATUS: marital } }),
    );
    expect(result).toMatchObject({ ok: true, answers: [{ item: "NEXT_OF_KIN" }] });
  });

  it("reports every missing required item, information and documents", () => {
    const result = resolveSubmission(input({ submitted: { NEXT_OF_KIN: null }, documentIds: {} }));
    expect(result).toEqual({ ok: false, error: "missing", items: ["DOC_SPM_CERTIFICATE", "NEXT_OF_KIN"] });
  });

  it("allows a missing optional document", () => {
    const result = resolveSubmission(
      input({
        requirements: [{ item: "DOC_TRANSCRIPT", required: false }],
        documentIds: {},
      }),
    );
    expect(result).toEqual({ ok: true, answers: [], documents: [], writeBack: [] });
  });

  it("reports invalid answers before missing ones", () => {
    const result = resolveSubmission(input({ submitted: { MARITAL_STATUS: { status: "ENGAGED" } }, documentIds: {} }));
    expect(result).toEqual({ ok: false, error: "invalid", items: ["MARITAL_STATUS"] });
  });

  it("refuses answers for items the intake does not ask for, and document items", () => {
    expect(resolveSubmission(input({ submitted: { DECLARATIONS: {} } }))).toEqual({
      ok: false,
      error: "unexpected",
      items: ["DECLARATIONS"],
    });
    expect(resolveSubmission(input({ submitted: { DOC_SPM_CERTIFICATE: "doc-other" } }))).toMatchObject({
      error: "unexpected",
    });
  });

  it("treats a stored answer that no longer fits the schema as missing", () => {
    const result = resolveSubmission(input({ profileAnswers: { NEXT_OF_KIN: { name: "X" } } }));
    expect(result).toEqual({ ok: false, error: "missing", items: ["NEXT_OF_KIN"] });
  });
});
