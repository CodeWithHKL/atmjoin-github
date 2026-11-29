"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveProfileAnswers } from "@/app/actions/profile";
import { ActionFeedback, type ActionMessage } from "@/components/feedback/ActionFeedback";
import { questionOptions } from "@/components/feedback/ask";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { AnswerFields } from "@/components/requirements/AnswerFields";
import { messages } from "@/lib/messages/en";
import { draftErrors, draftToValue, valueToDraft } from "@/lib/requirement-drafts";
import type { InfoItem } from "@/lib/requirements";

const text = messages.profile;
const newKey = () => crypto.randomUUID();

// One saved answer the apply form starts from. Saved on its own, so an error stays next to its item.
export function ProfileAnswerItem({ item, saved }: { item: InfoItem; saved: unknown }) {
  const router = useRouter();
  const { confirm, notify } = useFeedback();
  const [draft, setDraft] = useState(() => valueToDraft(item, saved, newKey));
  const [invalid, setInvalid] = useState<string[]>([]);
  const [message, setMessage] = useState<ActionMessage | null>(null);
  const [pending, startTransition] = useTransition();
  const label = messages.requirements.item[item];
  const filled = saved !== null && saved !== undefined;

  const save = () => {
    const failing = draftErrors(draft);
    setInvalid(failing);
    if (failing.length > 0) {
      setMessage({ ok: false, text: text.answerErrors.invalid });
      return;
    }
    setMessage(null);
    startTransition(async () => {
      const result = await saveProfileAnswers({ [item]: draftToValue(draft) });
      if (result.ok) {
        notify({ tone: "success", title: text.itemSaved(label) });
        router.refresh();
        return;
      }
      setMessage({ ok: false, text: text.answerErrors[result.error] });
    });
  };

  const clear = async () => {
    const confirmed = await confirm(questionOptions(text.confirmClear, { confirmLabel: text.clearItem, tone: "danger" }));
    if (!confirmed) return;
    startTransition(async () => {
      const result = await saveProfileAnswers({ [item]: null });
      if (result.ok) {
        setDraft(valueToDraft(item, null, newKey));
        setInvalid([]);
        notify({ tone: "success", title: text.itemCleared(label) });
        router.refresh();
        return;
      }
      setMessage({ ok: false, text: text.answerErrors[result.error] });
    });
  };

  return (
    <details className="group border-b border-(--line) py-4">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
        <span className="font-bold">{label}</span>
        <span className={`text-sm font-semibold ${filled ? "" : "text-(--muted)"}`}>
          {filled ? text.filledIn : text.notFilledIn}
          <span aria-hidden="true" className="ml-3 inline-block transition-transform group-open:rotate-180">
            ▾
          </span>
        </span>
      </summary>
      <div className="mt-4 space-y-4">
        <AnswerFields idPrefix={`profile-${item}`} draft={draft} onChange={setDraft} invalid={invalid} />
        <ActionFeedback message={message} onClose={() => setMessage(null)} />
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={save}
            disabled={pending}
            className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) disabled:opacity-60 sm:px-8"
          >
            <span>{text.saveItem}</span>
          </button>
          {filled && (
            <button
              type="button"
              onClick={clear}
              disabled={pending}
              className="nd-sub text-sm font-semibold disabled:opacity-50"
            >
              {text.clearItem}
            </button>
          )}
        </div>
      </div>
    </details>
  );
}
