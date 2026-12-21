/** Formats seconds as "minutes:seconds", such as 13:05. */
export function formatRunTime(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Parses "minutes:seconds" into seconds. Returns NaN for anything else, including a bare number. */
export function parseRunTime(typed: string): number {
  const match = /^(\d{1,3}):([0-5]\d)$/.exec(typed.trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : Number.NaN;
}
