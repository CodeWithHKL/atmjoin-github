import Link from "next/link";
import { ArrowRight, CircleHelp, ListChecks, Mail, MapPin, Phone } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { CONTACT } from "../guide/contactData";
import { TopoBackground } from "./TopoBackground";
import { RevealHeading } from "./RevealHeading";

const LINKS: { title: string; text: string; href: string; icon: LucideIcon }[] = [
  { title: "FAQ", text: "Common questions about applying", href: "/guide/faq", icon: CircleHelp },
  {
    title: "How to apply",
    text: "Step-by-step guide",
    href: "/guide/how-to-apply",
    icon: ListChecks,
  },
  { title: "Contact", text: "Reach the right branch", href: "/guide/contact", icon: Mail },
];

export function NeedHelp() {
  return (
    <section className="relative isolate overflow-hidden border-t border-(--line) bg-(--sub) px-6 py-14 sm:px-8 lg:px-12">
      <TopoBackground />
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 max-w-3xl">
          <RevealHeading
            className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl"
            text="Need help?"
          />
          <p className="mt-3 text-base text-(--muted) sm:text-lg">Find answers or get in touch.</p>
        </header>

        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {LINKS.map(({ title, text, href, icon: Icon }) => (
            <li key={title}>
              <Link
                href={href}
                className="group flex h-full items-center gap-4 border border-(--line) bg-(--bg) p-5 transition-colors hover:border-(--fg)"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-(--accent) text-(--on-accent)">
                  <Icon size={20} aria-hidden />
                </span>
                <span className="flex-1">
                  <span className="block font-(family-name:--font-rajdhani) text-2xl font-bold uppercase leading-none tracking-tight">
                    {title}
                  </span>
                  <span className="mt-1 block text-sm text-(--muted)">{text}</span>
                </span>
                <ArrowRight
                  size={20}
                  aria-hidden
                  className="shrink-0 transition-transform group-hover:translate-x-1"
                />
              </Link>
            </li>
          ))}
        </ul>

        <ul className="mt-8 flex flex-col gap-3 border-t border-(--line) pt-6 text-sm sm:text-base lg:flex-row lg:flex-wrap lg:gap-x-10">
          <li className="flex items-center gap-3">
            <Phone size={18} className="shrink-0 text-(--muted)" aria-hidden />
            <span className="sr-only">Phone</span>
            <a
              href={CONTACT.phone.href}
              className="font-semibold underline-offset-4 hover:underline"
            >
              {CONTACT.phone.label}
            </a>
          </li>
          <li className="flex items-center gap-3">
            <Mail size={18} className="shrink-0 text-(--muted)" aria-hidden />
            <span className="sr-only">Email</span>
            <a
              href={CONTACT.email.href}
              className="font-semibold underline-offset-4 hover:underline"
            >
              {CONTACT.email.label}
            </a>
          </li>
          <li className="flex items-start gap-3">
            <MapPin size={18} className="mt-0.5 shrink-0 text-(--muted)" aria-hidden />
            <span className="sr-only">Headquarters</span>
            <address className="not-italic">{CONTACT.address}</address>
          </li>
        </ul>
      </div>
    </section>
  );
}
