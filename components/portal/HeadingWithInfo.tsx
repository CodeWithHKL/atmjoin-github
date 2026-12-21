"use client";

import { Info } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { messages } from "@/lib/messages/en";

// Heading with an info button that toggles extra detail. Do not use it for warnings, which must stay visible.
export function HeadingWithInfo({
  topic,
  info,
  children,
}: {
  /** Heading text, used in the button's accessible name. */
  topic: string;
  info: string;
  /** The heading element. */
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <div className="flex items-center gap-1">
        {children}
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-controls={id}
          aria-label={messages.moreAbout(topic)}
          className={`-my-2 grid size-11 shrink-0 cursor-pointer place-items-center transition-colors hover:text-(--fg) ${open ? "text-(--fg)" : "text-(--muted)"}`}
        >
          <Info aria-hidden="true" className="size-5" />
        </button>
      </div>
      <p
        id={id}
        hidden={!open}
        className="mt-3 max-w-2xl border-l-4 border-(--accent) bg-(--sub) px-4 py-3 text-base"
      >
        {info}
      </p>
    </>
  );
}
