"use client";

import { CircleHelp, Trash2, TriangleAlert, type LucideIcon } from "lucide-react";
import { useEffect, useRef } from "react";
import { messages } from "@/lib/messages/en";

export interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** "danger" is for actions that cannot be undone; it shows a red confirm button. */
  tone?: "danger" | "default";
  icon?: "trash" | "warning" | "help";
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

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (options && !dialog.open) dialog.showModal();
    if (!options && dialog.open) dialog.close();
  }, [options]);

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
          <div className="mt-5 flex w-full flex-col-reverse items-center justify-center gap-3 sm:flex-row sm:gap-4">
            <button
              type="button"
              autoFocus
              onClick={() => onResolve(false)}
              className="h-10 w-full rounded-md border border-(--line) text-sm font-medium transition hover:bg-(--sub) active:scale-95 sm:w-36"
            >
              {options.cancelLabel ?? text.cancel}
            </button>
            <button
              type="button"
              onClick={() => onResolve(true)}
              className={`h-10 w-full rounded-md text-sm font-medium transition hover:opacity-90 active:scale-95 sm:w-36 ${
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
