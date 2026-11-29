"use client";

import { useState, useTransition } from "react";
import { applyToIntake, type ApplyResult } from "@/app/actions/application";
import { Alert } from "@/components/feedback/Alert";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { applyConfirmOptions, type IntakeConfirmFacts } from "@/components/feedback/intake-confirm";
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
  if (result.error === "requirements_missing" || result.error === "answers_invalid") {
    return {
      ok: false,
      lines: [text.applyErrors[result.error], ...result.items.map((item) => messages.requirements.item[item])],
    };
  }
  return { ok: false, lines: [text.applyErrors[result.error]] };
}

// The server decides everything; this only shows its answer
export function ApplyButton({ intakeId, intake }: { intakeId: string; intake: IntakeConfirmFacts }) {
  const { confirm } = useFeedback();
  const [outcome, setOutcome] = useState<ApplyOutcome | null>(null);
  const [pending, startTransition] = useTransition();

  const apply = async () => {
    const confirmed = await confirm(
      applyConfirmOptions(intake, messages.intakeConfirm.applyQuestion, messages.intakeConfirm.applyLabel),
    );
    if (!confirmed) return;
    startTransition(async () => {
      // The dialog only confirms once the typed code matches; the server checks the same code
      setOutcome(describe(await applyToIntake(intakeId, {}, intake.code)));
    });
  };

  if (outcome?.ok) return <Alert tone="success">{outcome.lines[0]}</Alert>;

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
      {outcome && (
        <div className="mt-3">
          <Alert tone="error" onClose={() => setOutcome(null)}>
            <div className="space-y-1">
              {outcome.lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </Alert>
        </div>
      )}
    </div>
  );
}
