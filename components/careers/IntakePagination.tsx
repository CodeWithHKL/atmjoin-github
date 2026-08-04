import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { pageHref } from "./IntakeFilters";
import type { IntakeQuery } from "./IntakeFilters";

// Previous / numbered / next links; nothing is rendered when everything fits on one page
export function IntakePagination({
  query,
  page,
  pages,
}: {
  query: IntakeQuery;
  page: number;
  pages: number;
}) {
  if (pages <= 1) return null;

  const box =
    "flex h-11 min-w-11 items-center justify-center border px-3 text-sm font-semibold transition-colors";

  return (
    <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? (
        <Link
          href={pageHref(query, page - 1)}
          className={`${box} border-(--line) hover:border-(--fg)`}
          aria-label="Previous page"
        >
          <ChevronLeft size={18} aria-hidden />
        </Link>
      ) : (
        <span className={`${box} border-(--line) text-(--muted) opacity-50`} aria-hidden>
          <ChevronLeft size={18} />
        </span>
      )}

      {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
        <Link
          key={n}
          href={pageHref(query, n)}
          aria-label={`Page ${n}`}
          aria-current={n === page ? "page" : undefined}
          className={`${box} ${n === page ? "border-(--fg) bg-(--fg) text-(--bg)" : "border-(--line) hover:border-(--fg)"}`}
        >
          {n}
        </Link>
      ))}

      {page < pages ? (
        <Link
          href={pageHref(query, page + 1)}
          className={`${box} border-(--line) hover:border-(--fg)`}
          aria-label="Next page"
        >
          <ChevronRight size={18} aria-hidden />
        </Link>
      ) : (
        <span className={`${box} border-(--line) text-(--muted) opacity-50`} aria-hidden>
          <ChevronRight size={18} />
        </span>
      )}
    </nav>
  );
}
