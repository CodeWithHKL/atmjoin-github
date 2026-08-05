"use client";

import { useState, useTransition } from "react";
import { applyToIntake, type ApplyResult } from "@/app/actions/application";
import { messages } from "@/lib/messages/en";

const text = messages.intakeDetail;

interface ApplyOutcome {
  ok: boolean;
  lines: string[];
}

function describe(result: ApplyResult): ApplyOutcome {
  if (result.ok) return { ok: true, lines: [text.applySuccess] };
  if (result.error === "not_eligible") {
    return {
      ok: false,
      lines: [
        text.applyErrors.not_eligible,
        ...result.failures.map((failure) => text.eligibilityFailures[failure]),
      ],
    };
  }
  return { ok: false, lines: [text.applyErrors[result.error]] };
}

// The server decides everything; this only shows its answer
export function ApplyButton({ intakeId }: { intakeId: string }) {
  const [outcome, setOutcome] = useState<ApplyOutcome | null>(null);
  const [pending, startTransition] = useTransition();

  const apply = () =>
    startTransition(async () => {
      setOutcome(describe(await applyToIntake(intakeId)));
    });

  if (outcome?.ok) return <p className="font-semibold">{outcome.lines[0]}</p>;

  return (
    <div>
      <button
        type="button"
        onClick={apply}
        disabled={pending}
        className="nd-btn-wipe nd-btn-solid w-full font-(family-name:--font-rajdhani) disabled:opacity-60"
      >
        <span>{pending ? text.applying : text.applyButton}</span>
      </button>
      <div role="alert" className="mt-3 space-y-1 text-sm font-semibold text-(--danger)">
        {outcome?.lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </div>
  );
}
