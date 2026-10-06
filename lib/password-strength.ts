import type { ZxcvbnFactory } from "@zxcvbn-ts/core";

export type StrengthLevel = "weak" | "fair" | "good" | "strong";

export interface PasswordStrength {
  level: StrengthLevel;
  /** What the person could change, in the library's own words; null when there is nothing to say. */
  advice: string | null;
}

/** zxcvbn scores 0 to 4. The two lowest are both "weak": neither is a password anyone should keep. */
export function strengthLevel(score: 0 | 1 | 2 | 3 | 4): StrengthLevel {
  switch (score) {
    case 0:
    case 1:
      return "weak";
    case 2:
      return "fair";
    case 3:
      return "good";
    case 4:
      return "strong";
  }
}

// Scoring a very long string is slow and adds nothing: the first characters decide the result
const MAX_SCORED_LENGTH = 100;

let checker: Promise<ZxcvbnFactory> | null = null;

// The library and its dictionaries are large, so they are fetched the first time a password is typed, in the
// browser, and only on the page that asks. Nothing is sent anywhere: the password is scored on this device.
function loadChecker(): Promise<ZxcvbnFactory> {
  checker ??= (async () => {
    const [core, common, english] = await Promise.all([
      import("@zxcvbn-ts/core"),
      import("@zxcvbn-ts/language-common"),
      import("@zxcvbn-ts/language-en"),
    ]);
    return new core.ZxcvbnFactory({
      dictionary: { ...common.dictionary, ...english.dictionary },
      graphs: common.adjacencyGraphs,
      translations: english.translations,
    });
  })();
  return checker;
}

/**
 * How guessable a password is. `userInputs` are words the person is known to use (their email, for one), which the
 * estimate treats as easy guesses.
 */
export async function scorePassword(password: string, userInputs: readonly string[] = []): Promise<PasswordStrength> {
  const factory = await loadChecker();
  const result = factory.check(password.slice(0, MAX_SCORED_LENGTH), userInputs.filter(Boolean));
  return {
    level: strengthLevel(result.score),
    advice: result.feedback.warning || result.feedback.suggestions[0] || null,
  };
}

/** The words in an email address that are worth treating as guessable: the whole address and the name before the @. */
export function emailGuesses(email: string): string[] {
  const trimmed = email.trim();
  return trimmed ? [trimmed, trimmed.split("@")[0]] : [];
}
