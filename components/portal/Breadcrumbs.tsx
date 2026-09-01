import Link from "next/link";

export interface Crumb {
  label: string;
  /** Left out on the current page. */
  href?: string;
}

// Where you are, with a link up to each parent. The last crumb is the current page. Used on pages with a light
// background; the public pages have their own copy on the dark hero band.
export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-(--muted)">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <li key={`${index}-${crumb.label}`} className="flex items-center gap-2">
              {last || !crumb.href ? (
                <span
                  aria-current={last ? "page" : undefined}
                  className={last ? "font-semibold text-(--fg)" : ""}
                >
                  {crumb.label}
                </span>
              ) : (
                <Link href={crumb.href} className="nd-sub hover:text-(--fg)">
                  {crumb.label}
                </Link>
              )}
              {!last && <span aria-hidden>/</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
