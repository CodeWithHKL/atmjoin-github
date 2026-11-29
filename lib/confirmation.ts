/**
 * Typed confirmation for irreversible applicant actions (apply, withdraw): the applicant types the
 * intake's code, which makes them look at which intake they are acting on. The same check runs in
 * the dialog and on the server, so skipping the dialog does not skip it.
 * Case and surrounding spaces are ignored; everything else must match.
 */
export function matchesConfirmCode(typed: unknown, code: string): boolean {
  return typeof typed === "string" && typed.trim().toUpperCase() === code.toUpperCase();
}
