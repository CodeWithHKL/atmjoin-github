"use client";

import { CircleHelp, Trash2, TriangleAlert, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { fieldClass } from "@/components/auth/TextField";
import { groupConfirmNumber, matchesConfirmNumber } from "@/lib/confirmation";
import { messages } from "@/lib/messages/en";

export interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** "danger" is for actions that cannot be undone; it shows a red confirm button. */
  tone?: "danger" | "default";
  icon?: "trash" | "warning" | "help";
  /** Facts about what is being acted on, shown as a short list (for example the intake's title and dates). */
  details?: { label: string; value: string }[];
  /**
   * Six digits the person must type back before the confirm button works: a deliberate pause before
   * something irreversible. Make a fresh one each time (newConfirmNumber in lib/confirmation).
   */
  confirmNumber?: string;
}

const ICONS: Record<NonNullable<ConfirmOptions["icon"]>, LucideIcon> = {
  trash: Trash2,
  warning: TriangleAlert,
  help: CircleHelp,
};

// A modal question. It is a native <dialog>: focus stays inside while it is open and Escape cancels. The Cancel button
// has focus first, so pressing Enter by habit never confirms something irreversible.
export function ConfirmDialog({
  options,
  onResolve,
}: {
  options: ConfirmOptions | null;
  onResolve: (confirmed: boolean) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const text = messages.feedback;
  const danger = (options?.tone ?? "default") === "danger";
  const Icon = ICONS[options?.icon ?? (danger ? "warning" : "help")];
  const [typed, setTyped] = useState("");
  const expected = options?.confirmNumber;
  const unlocked = expected === undefined || matchesConfirmNumber(typed, expected);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (options && !dialog.open) dialog.showModal();
    if (!options && dialog.open) dialog.close();
  }, [options]);

  // Every question starts with an empty box, so a code typed for one item never confirms another
  const [shownFor, setShownFor] = useState(options);
  if (shownFor !== options) {
    setShownFor(options);
    setTyped("");
  }

  return (
    <dialog
      ref={ref}
      className="feedback-dialog"
      aria-labelledby="feedback-dialog-title"
      aria-describedby="feedback-dialog-description"
      onCancel={(event) => {
        event.preventDefault();
        onResolve(false);
      }}
      // A click on the dim area around the card, not on the card itself, cancels
      onClick={(event) => {
        if (event.target === event.currentTarget) onResolve(false);
      }}
    >
      {options && (
        <div className="flex w-[min(92vw,460px)] flex-col items-center rounded-xl border border-(--line) bg-(--bg) px-5 py-6 text-(--fg) shadow-(--shadow-menu)">
          <div
            className={`flex items-center justify-center rounded-full p-4 ${
              danger ? "bg-(--alert-error)/15 text-(--alert-error)" : "bg-(--accent)/25 text-(--fg)"
            }`}
          >
            <Icon size={24} aria-hidden />
          </div>
          <h2 id="feedback-dialog-title" className="mt-4 text-center text-xl font-semibold">
            {options.title}
          </h2>
          <p id="feedback-dialog-description" className="mt-2 text-center text-sm text-(--muted)">
            {options.description}
          </p>
          {options.details && options.details.length > 0 && (
            <dl className="mt-4 w-full rounded-md border border-(--line) px-4 py-2 text-sm">
              {options.details.map((detail) => (
                <div key={detail.label} className="flex justify-between gap-4 py-1">
                  <dt className="text-(--muted)">{detail.label}</dt>
                  <dd className="text-right font-semibold">{detail.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {expected !== undefined && (
            <form
              className="mt-4 w-full"
              onSubmit={(event) => {
                // Enter in the box confirms only once the text matches
                event.preventDefault();
                if (unlocked) onResolve(true);
              }}
            >
              {/* The label carries the number for screen readers; this large copy is for the eyes */}
              <p
                aria-hidden="true"
                className="mb-3 rounded-md bg-(--sub) py-3 text-center font-mono text-3xl font-bold tracking-[0.3em] select-none"
              >
                {groupConfirmNumber(expected)}
              </p>
              <label htmlFor="feedback-dialog-typed" className="block text-sm font-semibold">
                {text.typeToConfirm(groupConfirmNumber(expected))}
              </label>
              <input
                id="feedback-dialog-typed"
                autoFocus
                autoComplete="off"
                inputMode="numeric"
                maxLength={9}
                spellCheck={false}
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                aria-describedby="feedback-dialog-typed-hint"
                className={`${fieldClass} text-center text-xl tracking-[0.2em]`}
              />
              <p id="feedback-dialog-typed-hint" className="mt-1 text-xs text-(--muted)">
                {text.typeToConfirmHint}
              </p>
            </form>
          )}
          <div className="mt-5 flex w-full flex-col-reverse items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <button
              type="button"
              autoFocus={expected === undefined}
              onClick={() => onResolve(false)}
              className="h-10 w-full rounded-md border border-(--line) text-sm font-medium transition hover:bg-(--sub) active:scale-95 sm:w-36"
            >
              {options.cancelLabel ?? text.cancel}
            </button>
            <button
              type="button"
              disabled={!unlocked}
              onClick={() => onResolve(true)}
              className={`h-10 w-full rounded-md text-sm font-medium transition hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 sm:w-36 ${
                danger ? "bg-(--alert-error) text-(--on-dark)" : "bg-(--accent) text-(--on-accent)"
              }`}
            >
              {options.confirmLabel ?? text.confirm}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
