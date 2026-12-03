import Link from "next/link";

// Ten links split over the first two columns
const COLUMNS: { label: string; href: string }[][] = [
  [
    { label: "Army", href: "/branches/army" },
    { label: "Navy", href: "/branches/navy" },
    { label: "Air Force", href: "/branches/air-force" },
    { label: "Intakes", href: "/careers/intakes" },
    { label: "Find your fit", href: "/find-your-fit" },
  ],
  [
    { label: "General requirements", href: "/eligibility/general" },
    { label: "Medical and Physical", href: "/eligibility/medical-and-physical" },
    { label: "How to apply", href: "/guide/how-to-apply" },
    { label: "FAQ", href: "/guide/faq" },
    { label: "Contact", href: "/guide/contact" },
  ],
];

const LEGAL = [
  { label: "Privacy policy", href: "/privacy" },
  { label: "Accessibility", href: "/accessibility" },
  { label: "Sitemap", href: "/sitemap" },
];

// Fixed dark in both themes, so it reads as the end of the page
export function Footer() {
  return (
    <footer className="border-t border-(--band-edge) bg-(--footer) px-6 pb-8 pt-16 text-(--on-dark) sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4 lg:gap-12">
          {COLUMNS.map((col, i) => (
            <nav key={i} aria-label={i === 0 ? "Footer: explore" : "Footer: apply"}>
              <ul className="space-y-3">
                {col.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="nd-sub font-(family-name:--font-rajdhani) text-lg font-bold uppercase tracking-wider"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <p className="text-sm leading-relaxed text-(--on-dark)/70">
            All of the work in ATM Join work is conceptual as an initiative idea to redesign the
            current Angkatan Tentera Malaysia recruitment system to provide a modern approach of web
            system and application portal.
          </p>

          <div className="lg:text-right">
            <Link
              href="/"
              aria-label="ATMJOIN home"
              className="inline-block font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight"
            >
              ATM<span className="text-(--accent)">JOIN</span>
            </Link>
          </div>
        </div>

        <ul className="mt-14 flex flex-wrap gap-x-8 gap-y-3 border-t border-(--on-dark)/15 pt-6 text-sm text-(--on-dark)/70">
          {LEGAL.map((l) => (
            <li key={l.label}>
              <Link href={l.href} className="nd-sub hover:text-(--on-dark)">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
