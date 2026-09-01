import { X } from "lucide-react";
import { messages } from "@/lib/messages/en";
import { TONE_ICON, TOAST_ICON_COLOUR, type Tone } from "./tones";

// A short message that appears over the page and goes away by itself. The provider puts it in a live region.
export function Toast({
  tone,
  title,
  description,
  onClose,
}: {
  tone: Tone;
  title: string;
  description?: string;
  onClose: () => void;
}) {
  const Icon = TONE_ICON[tone];
  return (
    <div className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded border border-(--line) bg-(--bg) p-3 text-sm shadow-(--shadow-menu)">
      <Icon size={18} className={`mt-0.5 shrink-0 ${TOAST_ICON_COLOUR[tone]}`} aria-hidden />
      <div className="flex-1">
        <p className="font-semibold">{title}</p>
        {description && <p className="text-(--muted)">{description}</p>}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label={messages.feedback.close}
        className="cursor-pointer text-(--muted) transition hover:text-(--fg) active:scale-95"
      >
        <X size={16} aria-hidden />
      </button>
    </div>
  );
}
