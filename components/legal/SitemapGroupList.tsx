import Link from "next/link";
import type { SitemapGroup } from "./sitemapData";

export function SitemapGroupList({ group }: { group: SitemapGroup }) {
  const headingClass =
    "font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight sm:text-3xl";
  return (
    <section className="border-t border-(--line) pt-6">
      <h2 className={headingClass}>
        {group.href ? (
          <Link href={group.href} className="nd-sub">
            {group.label}
          </Link>
        ) : (
          group.label
        )}
      </h2>
      {group.links.length > 0 && (
        <ul className="mt-4 space-y-2 sm:text-lg">
          {group.links.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="nd-sub text-(--fg)/90 hover:text-(--fg)">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
