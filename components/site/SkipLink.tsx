import { messages } from "@/lib/messages/en";

export const MAIN_CONTENT_ID = "main-content";

// WCAG 2.4.1 (bypass blocks): the first stop for Tab, so keyboard and screen-reader users can jump past the navbar.
// Hidden until focused; then it shows above the fixed navbar (z-50).
export function SkipLink() {
  return (
    <a
      href={`#${MAIN_CONTENT_ID}`}
      className="sr-only bg-(--accent) font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-wider text-(--on-accent) focus:not-sr-only focus:fixed focus:px-5 focus:py-3 focus:left-4 focus:top-4 focus:z-60"
    >
      {messages.skipToContent}
    </a>
  );
}
