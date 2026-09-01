import { messages } from "@/lib/messages/en";
import type { ConfirmOptions } from "./ConfirmDialog";

/**
 * Builds a confirmation from one sentence of message text: the question up to the first "?" is the title and what
 * follows is the explanation. A bare question gets a generic line, so every dialog has a title and a description.
 */
export function questionOptions(
  sentence: string,
  options: Pick<ConfirmOptions, "confirmLabel" | "tone" | "icon">,
): ConfirmOptions {
  const end = sentence.indexOf("? ");
  const title = end === -1 ? sentence : sentence.slice(0, end + 1);
  const description = end === -1 ? messages.feedback.areYouSure : sentence.slice(end + 2);
  return { title, description, ...options };
}
