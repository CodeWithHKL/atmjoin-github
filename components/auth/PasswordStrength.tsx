"use client";

import { useDeferredValue, useEffect, useState } from "react";
import { emailGuesses, scorePassword, type PasswordStrength as Strength, type StrengthLevel } from "@/lib/password-strength";
import { messages } from "@/lib/messages/en";

const text = messages.auth.strength;

const SEGMENTS = 4;
const FILLED: Record<StrengthLevel, number> = { weak: 1, fair: 2, good: 3, strong: 4 };
const COLOUR: Record<StrengthLevel, string> = {
  weak: "bg-(--glass-meter-weak)",
  fair: "bg-(--glass-meter-fair)",
  good: "bg-(--glass-meter-good)",
  strong: "bg-(--glass-meter-strong)",
};

// Advice only: it never blocks the form, and the server's own length rule is the one that counts. The words are real
// text in a polite live region, so the meter does not rely on colour.
export function PasswordStrength({ password, email }: { password: string; email: string }) {
  // The result is kept with the password it was worked out for, so an old result is never shown for a new password
  const [scored, setScored] = useState<{ password: string; strength: Strength } | null>(null);
  // Scoring waits for a pause in typing, so keys never stall behind the library
  const typed = useDeferredValue(password);

  useEffect(() => {
    if (!typed) return;
    let current = true;
    scorePassword(typed, emailGuesses(email)).then((strength) => {
      if (current) setScored({ password: typed, strength });
    });
    return () => {
      current = false;
    };
  }, [typed, email]);

  const strength = scored && scored.password === typed ? scored.strength : null;

  if (!password) return null;

  return (
    <div className="-mt-2 text-sm" data-testid="password-strength">
      <div className="flex gap-1.5" aria-hidden="true">
        {Array.from({ length: SEGMENTS }, (_, index) => (
          <span
            key={index}
            className={`h-1.5 flex-1 rounded-full ${strength && index < FILLED[strength.level] ? COLOUR[strength.level] : "bg-(--glass-meter-track)"}`}
          />
        ))}
      </div>
      <p className="mt-1.5 text-(--glass-muted)" aria-live="polite">
        {strength ? (
          <>
            {text.caption}: <strong className="text-(--glass-fg)">{text.levels[strength.level]}</strong>
            {strength.advice && <span>. {strength.advice}</span>}
          </>
        ) : (
          text.checking
        )}
      </p>
    </div>
  );
}
