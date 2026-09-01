"use client";

import { Alert } from "./Alert";

export interface ActionMessage {
  ok: boolean;
  text: string;
}

// The result of a form or button action, shown under it. A success reads as a success alert, anything else as an
// error. Nothing is rendered until there is a message, so the layout does not jump around.
export function ActionFeedback({
  message,
  onClose,
}: {
  message: ActionMessage | null | undefined;
  onClose?: () => void;
}) {
  if (!message) return null;
  return (
    <div className="mt-3">
      <Alert tone={message.ok ? "success" : "error"} onClose={onClose}>
        {message.text}
      </Alert>
    </div>
  );
}
