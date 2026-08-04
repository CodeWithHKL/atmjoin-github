import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { BRANCHES } from "../branches/data";
import { SERVICE_CONTACTS, mapsUrl } from "./contactData";

// One card per service with its recruitment phone and email, plus links to the branch page and its intakes
export function ServiceContacts() {
  return (
    <section className="px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            Reach the right branch
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            For questions about one service, contact its recruitment team.
          </p>
        </header>

        <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {BRANCHES.map((b) => {
            const c = SERVICE_CONTACTS[b.slug];
            return (
              <li
                key={b.slug}
                className="flex flex-col border border-(--line) border-t-4 bg-(--bg) p-6"
                style={{ borderTopColor: b.accent }}
              >
                <div className="flex items-center gap-4">
                  <Image
                    src={b.logo.src}
                    alt=""
                    width={b.logo.width}
                    height={b.logo.height}
                    className="h-14 w-auto"
                  />
                  <h3 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase tracking-tight">
                    {b.name}
                  </h3>
                </div>

                <ul className="mt-5 space-y-3 text-sm sm:text-base">
                  <li className="flex items-start gap-3">
                    <Phone size={18} className="mt-0.5 shrink-0 text-(--muted)" aria-hidden />
                    <a
                      href={c.phone.href}
                      className="font-semibold underline-offset-4 hover:underline"
                    >
                      {c.phone.label}
                    </a>
                  </li>
                  <li className="flex items-start gap-3">
                    <Mail size={18} className="mt-0.5 shrink-0 text-(--muted)" aria-hidden />
                    <a
                      href={c.email.href}
                      className="min-w-0 break-words font-semibold underline-offset-4 hover:underline"
                    >
                      {c.email.label}
                    </a>
                  </li>
                  <li className="flex items-start gap-3">
                    <MapPin size={18} className="mt-0.5 shrink-0 text-(--muted)" aria-hidden />
                    <span>
                      <span className="block">{c.location}</span>
                      <a
                        href={mapsUrl(c.location)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-(--muted) underline-offset-4 hover:decoration-(--fg)"
                      >
                        Open in Google Maps
                        <ExternalLink size={14} aria-hidden />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    </span>
                  </li>
                </ul>

                <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
                  <Link
                    href={`/careers/intakes?branch=${b.slug}`}
                    className="inline-flex items-center gap-1.5 underline decoration-(--muted) underline-offset-4 hover:decoration-(--fg)"
                  >
                    {`${b.name} intakes`}
                    <ArrowRight size={14} aria-hidden />
                  </Link>
                  <Link
                    href={`/branches/${b.slug}`}
                    className="inline-flex items-center gap-1.5 underline decoration-(--muted) underline-offset-4 hover:decoration-(--fg)"
                  >
                    {`About the ${b.name}`}
                    <ArrowRight size={14} aria-hidden />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
