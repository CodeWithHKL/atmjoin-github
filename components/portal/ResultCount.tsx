import { resultRange, type Page } from "@/lib/pagination";
import { messages } from "@/lib/messages/en";

// "Showing 21 to 40 of 45 intakes": what this page holds out of everything that matches. Nothing when there is no match.
export function ResultCount({
  page,
  noun,
}: {
  page: Pick<Page<unknown>, "page" | "pageSize" | "total" | "items">;
  noun: string;
}) {
  const { from, to, total } = resultRange(page);
  if (total === 0) return null;
  return (
    <p className="mt-8 text-sm text-(--muted)" aria-live="polite">
      {messages.pagination.showing(from, to, total, noun)}
    </p>
  );
}
