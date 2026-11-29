/**
 * Confirmation for applicant actions on an intake. Withdrawing and answering an offer, which are hard to undo, ask the person
 * to type back a random six-digit number shown in the dialog: a deliberate pause that is easy on a
 * phone's number pad. Each of these actions, and applying, sends the intake's code from the page, and the
 * server refuses the action unless it matches the intake being acted on.
 * Case and surrounding spaces in the code are ignored; everything else must match.
 */
export function matchesConfirmCode(typed: unknown, code: string): boolean {
  return typeof typed === "string" && typed.trim().toUpperCase() === code.toUpperCase();
}

/** Six random digits for the person to type back. Leading zeros are kept. `random` is injectable for tests. */
export function newConfirmNumber(random: () => number = secureRandom): string {
  return String(Math.floor(random() * 1_000_000)).padStart(6, "0");
}

/** "482913" as "482 913": two short groups are easier to read and type. */
export function groupConfirmNumber(digits: string): string {
  return `${digits.slice(0, 3)} ${digits.slice(3)}`;
}

/** What the person typed matches the number shown; spaces anywhere are ignored. */
export function matchesConfirmNumber(typed: string, digits: string): boolean {
  return typed.replace(/\s/g, "") === digits;
}

function secureRandom(): number {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] / 2 ** 32;
}
