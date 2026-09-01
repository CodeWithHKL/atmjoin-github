import { X } from "lucide-react";
import type { ReactNode } from "react";
import { messages } from "@/lib/messages/en";
import { FILL_STYLE, LIGHT_STYLE, TONE_ICON, type Tone } from "./tones";

// An inline message. "light" is a tinted box; "fill" adds a solid bar on the left. Errors and warnings are announced
// at once (role alert); other tones are announced politely (role status).
export function Alert({
  tone,
  variant = "light",
  children,
  onClose,
}: {
  tone: Tone;
  variant?: "light" | "fill";
  children: ReactNode;
  onClose?: () => void;
}) {
  const Icon = TONE_ICON[tone];
  const role = tone === "success" ? "status" : "alert";
  const close = onClose && (
    <button
      type="button"
      onClick={onClose}
      aria-label={messages.feedback.close}
      className="ml-2 shrink-0 cursor-pointer transition-all hover:opacity-70 active:scale-90"
    >
      <X size={20} aria-hidden />
    </button>
  );

  if (variant === "fill") {
    const style = FILL_STYLE[tone];
    return (
      <div role={role} className={`flex w-full items-stretch justify-between shadow ${style.box}`}>
        <div className={`w-1.5 shrink-0 ${style.bar}`} aria-hidden />
        <div className="flex flex-1 items-center gap-2 px-3 py-2.5">
          <Icon size={20} className="shrink-0" aria-hidden />
          <div className="text-sm">{children}</div>
        </div>
        {onClose && <div className="flex items-center pr-3">{close}</div>}
      </div>
    );
  }

  return (
    <div
      role={role}
      className={`flex min-h-10 w-full items-center justify-between rounded px-3 py-2 ${LIGHT_STYLE[tone]}`}
    >
      <div className="flex items-center gap-2">
        <Icon size={20} className="shrink-0" aria-hidden />
        <div className="text-sm">{children}</div>
      </div>
      {close}
    </div>
  );
}
