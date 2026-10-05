import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { pageNumbers } from "@/lib/pagination";

const box =
  "flex h-11 min-w-11 items-center justify-center border px-3 text-sm font-semibold transition-colors";

// Previous / numbered / next links for any list; nothing is rendered when everything fits on one page
export function PageNav({
  page,
  pageCount,
  hrefFor,
}: {
  page: number;
  pageCount: number;
  hrefFor: (page: number) => string;
}) {
  if (pageCount <= 1) return null;
  const numbers = pageNumbers(page, pageCount);

  return (
    <nav aria-label="Pagination" className="mt-10 flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? (
        <Link
          href={hrefFor(page - 1)}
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
      {numbers.map((number, index) =>
        number === "gap" ? (
          // Hidden pages. Not a link; the neighbouring numbers already say where you are.
          <span
            key={`gap-${numbers[index - 1]}`}
            aria-hidden
            className={`${box} border-transparent text-(--muted)`}
          >
            …
          </span>
        ) : (
          <Link
            key={number}
            href={hrefFor(number)}
            aria-label={`Page ${number}`}
            aria-current={number === page ? "page" : undefined}
            className={`${box} ${number === page ? "border-(--fg) bg-(--fg) text-(--bg)" : "border-(--line) hover:border-(--fg)"}`}
          >
            {number}
          </Link>
        ),
      )}
      {page < pageCount ? (
        <Link
          href={hrefFor(page + 1)}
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
