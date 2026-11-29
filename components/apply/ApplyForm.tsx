"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { applyToIntake, type ApplyResult } from "@/app/actions/application";
import { Alert } from "@/components/feedback/Alert";
import { applyConfirmOptions, type IntakeConfirmFacts } from "@/components/feedback/intake-confirm";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { AnswerFields } from "@/components/requirements/AnswerFields";
import type { DocumentKind, RequirementItem } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import {
  draftErrors,
  draftToValue,
  isDraftEmpty,
  valueToDraft,
  type AnswerDraft,
} from "@/lib/requirement-drafts";
import type { InfoItem } from "@/lib/requirements";

const text = messages.applyForm;
const newKey = () => crypto.randomUUID();

export interface ApplyFormItem {
  item: InfoItem;
  required: boolean;
  prefill: unknown;
}

type Problem = { lines: string[] } | null;

function describeFailure(result: Exclude<ApplyResult, { ok: true }>): string[] {
  const errors = messages.intakeDetail.applyErrors;
  if (result.error === "not_eligible") {
    return [
      errors.not_eligible,
      ...result.failures.map((failure) => messages.intakeDetail.eligibilityFailures[failure]),
    ];
  }
  if (result.error === "requirements_missing" || result.error === "answers_invalid") {
    return [errors[result.error], ...result.items.map((item) => messages.requirements.item[item])];
  }
  if (result.error === "documents_missing") {
    return [errors.documents_missing, ...result.kinds.map((kind) => messages.documents.kind[kind])];
  }
  return [errors[result.error]];
}

// Pre-filled from the profile. The server rechecks everything, including the documents above this form.
export function ApplyForm({
  intakeId,
  intake,
  items,
  missingDocuments,
}: {
  intakeId: string;
  intake: IntakeConfirmFacts;
  items: readonly ApplyFormItem[];
  /** Required core documents not uploaded yet; the page refreshes after each upload. */
  missingDocuments: readonly DocumentKind[];
}) {
  const router = useRouter();
  const { confirm, notify } = useFeedback();
  const alertRef = useRef<HTMLDivElement>(null);
  const [drafts, setDrafts] = useState<Partial<Record<InfoItem, AnswerDraft>>>(() =>
    Object.fromEntries(
      items.map((entry) => [entry.item, valueToDraft(entry.item, entry.prefill, newKey)]),
    ),
  );
  const [invalid, setInvalid] = useState<Partial<Record<InfoItem, string[]>>>({});
  const [missing, setMissing] = useState<RequirementItem[]>([]);
  const [problem, setProblem] = useState<Problem>(null);
  const [pending, startTransition] = useTransition();

  const showProblem = (lines: string[]) => {
    setProblem({ lines });
    // Move focus to the summary so keyboard and screen-reader users land on what to fix
    requestAnimationFrame(() => alertRef.current?.focus());
  };

  const submit = async () => {
    const nextInvalid: Partial<Record<InfoItem, string[]>> = {};
    const nextMissing: RequirementItem[] = [];
    const answers: Record<string, unknown> = {};
    for (const entry of items) {
      const draft = drafts[entry.item];
      if (!draft) continue;
      if (isDraftEmpty(draft)) {
        // An empty optional item is sent as "not answered"; an empty required one is caught here
        if (entry.required) nextMissing.push(entry.item);
        answers[entry.item] = null;
        continue;
      }
      const failing = draftErrors(draft);
      if (failing.length > 0) nextInvalid[entry.item] = failing;
      answers[entry.item] = draftToValue(draft);
    }
    setInvalid(nextInvalid);
    setMissing(nextMissing);
    const flagged = [...nextMissing, ...(Object.keys(nextInvalid) as InfoItem[])];
    if (missingDocuments.length > 0 || flagged.length > 0) {
      showProblem([
        ...(missingDocuments.length > 0
          ? [
              messages.intakeDetail.applyErrors.documents_missing,
              ...missingDocuments.map((kind) => messages.documents.kind[kind]),
            ]
          : []),
        ...(flagged.length > 0
          ? [text.fixBelow, ...flagged.map((item) => messages.requirements.item[item])]
          : []),
      ]);
      return;
    }
    setProblem(null);

    const confirmed = await confirm(applyConfirmOptions(intake, text.confirmSubmit, text.submit));
    if (!confirmed) return;
    startTransition(async () => {
      // Sent by the page, not typed: the server refuses it unless it is this intake's code
      const result = await applyToIntake(intakeId, answers, intake.code);
      if (result.ok) {
        notify({ tone: "success", title: text.submitted });
        router.push("/applications");
        return;
      }
      if (result.error === "requirements_missing") setMissing(result.items);
      showProblem(describeFailure(result));
    });
  };

  return (
    <div className="space-y-10">
      {items.length > 0 && (
        <section aria-labelledby="apply-information">
          <h2
            id="apply-information"
            className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight"
          >
            {text.informationTitle}
          </h2>
          <p className="mt-2 text-(--muted)">{text.informationIntro}</p>
          <div className="mt-4 space-y-6">
            {items.map((entry) => {
              const draft = drafts[entry.item];
              if (!draft) return null;
              return (
                <fieldset key={entry.item} className="border border-(--line) p-5">
                  <legend className="px-2 font-bold">
                    {messages.requirements.item[entry.item]}{" "}
                    <span
                      className={`text-sm ${entry.required ? "" : "font-normal text-(--muted)"}`}
                    >
                      ({entry.required ? text.required : text.optional})
                    </span>
                  </legend>
                  {missing.includes(entry.item) && (
                    <p className="mb-3 text-sm font-semibold text-(--danger)">
                      {text.requiredMissing}
                    </p>
                  )}
                  <AnswerFields
                    idPrefix={`apply-${entry.item}`}
                    draft={draft}
                    onChange={(next) =>
                      setDrafts((current) => ({ ...current, [entry.item]: next }))
                    }
                    invalid={invalid[entry.item] ?? []}
                  />
                </fieldset>
              );
            })}
          </div>
        </section>
      )}

      {problem && (
        <div ref={alertRef} tabIndex={-1} className="outline-none">
          <Alert tone="error" onClose={() => setProblem(null)}>
            <div className="space-y-1">
              {problem.lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </Alert>
        </div>
      )}

      <div className="border-t border-(--line) pt-6">
        {items.length > 0 && <p className="mb-4 max-w-2xl text-(--muted)">{text.writeBack}</p>}
        <button
          type="button"
          onClick={submit}
          disabled={pending}
          className="nd-btn-wipe nd-btn-solid w-full font-(family-name:--font-rajdhani) disabled:opacity-60 sm:w-auto sm:px-10"
        >
          <span>{pending ? text.submitting : text.submit}</span>
        </button>
      </div>
    </div>
  );
}
