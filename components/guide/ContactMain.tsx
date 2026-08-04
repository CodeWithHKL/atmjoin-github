import Image from "next/image";
import { Clock, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { CONTACT, mapsUrl } from "./contactData";

// General recruitment enquiries: phone, email, address (with a Google Maps link) and opening hours
export function ContactMain() {
  return (
    <section className="border-t border-(--line) bg-(--sub) px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 flex max-w-3xl items-center gap-5 sm:gap-6">
          <Image
            src="/ATM_Logo.png"
            alt="Angkatan Tentera Malaysia emblem"
            width={250}
            height={257}
            className="h-20 w-auto shrink-0 sm:h-28"
          />
          <div>
            <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
              General recruitment enquiries
            </h2>
            <p className="mt-4 text-base text-(--muted) sm:text-lg">
              For questions about joining the ATM in general.
            </p>
          </div>
        </header>

        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <li className="flex items-start gap-4 border border-(--line) bg-(--bg) p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-(--accent) text-(--on-accent)">
              <Phone size={20} aria-hidden />
            </span>
            <div>
              <h3 className="font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
                Phone
              </h3>
              <a
                href={CONTACT.phone.href}
                className="mt-1 block text-xl font-semibold underline-offset-4 hover:underline"
              >
                {CONTACT.phone.label}
              </a>
            </div>
          </li>
          <li className="flex items-start gap-4 border border-(--line) bg-(--bg) p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-(--accent) text-(--on-accent)">
              <Mail size={20} aria-hidden />
            </span>
            <div className="min-w-0">
              <h3 className="font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
                Email
              </h3>
              <a
                href={CONTACT.email.href}
                className="mt-1 block break-words text-xl font-semibold underline-offset-4 hover:underline"
              >
                {CONTACT.email.label}
              </a>
            </div>
          </li>
          <li className="flex items-start gap-4 border border-(--line) bg-(--bg) p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-(--accent) text-(--on-accent)">
              <MapPin size={20} aria-hidden />
            </span>
            <div>
              <h3 className="font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
                Address
              </h3>
              <p className="mt-1 text-base">{CONTACT.address}</p>
              <a
                href={mapsUrl(CONTACT.address)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-(--muted) underline-offset-4 hover:decoration-(--fg)"
              >
                Open in Google Maps
                <ExternalLink size={14} aria-hidden />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </div>
          </li>
          <li className="flex items-start gap-4 border border-(--line) bg-(--bg) p-5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-(--accent) text-(--on-accent)">
              <Clock size={20} aria-hidden />
            </span>
            <div>
              <h3 className="font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
                Opening hours
              </h3>
              <p className="mt-1">
                <span className="border border-(--line) px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-(--muted)">
                  To be confirmed by ATM
                </span>
              </p>
            </div>
          </li>
        </ul>
      </div>
    </section>
  );
}
