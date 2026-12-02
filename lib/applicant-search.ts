import type { Prisma } from "@/generated/prisma/client";

/**
 * What staff typed in the applicants search: an application code, an IC number (exact match only, so the box
 * can't be used to browse IC numbers by prefix), part of an email (anything with an @), or part of a name.
 */
export type ApplicantSearch =
  | { by: "code"; value: string }
  | { by: "ic"; value: string }
  | { by: "email"; value: string }
  | { by: "name"; value: string };

export function parseApplicantSearch(raw: string | undefined): ApplicantSearch | null {
  const text = (raw ?? "").trim().slice(0, 80);
  if (text === "") return null;
  if (/^APP-/i.test(text)) return { by: "code", value: text.toUpperCase() };
  // IC numbers are stored as 12 digits; accept the usual 000000-00-0000 form and stray spaces
  const digits = text.replace(/[\s-]/g, "");
  if (/^\d{12}$/.test(digits)) return { by: "ic", value: digits };
  if (text.includes("@")) return { by: "email", value: text.toLowerCase() };
  return { by: "name", value: text };
}

/**
 * The search box on one intake's pages (applicants, stage worklists): part of a name or of an application
 * code. IC number and email are left out on purpose; those belong to the Applicants menu, and matching on
 * them here would let the box be used to probe sensitive data from a list view.
 */
export function intakeSearchWhere(raw: string | undefined): Prisma.ApplicationWhereInput {
  const text = (raw ?? "").trim().slice(0, 80);
  if (text === "") return {};
  return {
    OR: [
      { fullNameAtApply: { contains: text, mode: "insensitive" } },
      { code: { contains: text, mode: "insensitive" } },
    ],
  };
}
