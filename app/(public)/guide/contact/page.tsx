import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ApplyStrip } from "@/components/eligibility/ApplyStrip";
import { RequirementGroup } from "@/components/eligibility/RequirementGroup";
import { ContactMain } from "@/components/guide/ContactMain";
import { ServiceContacts } from "@/components/guide/ServiceContacts";
import { BEFORE_CONTACT, MESSAGE_CHECKLIST } from "@/components/guide/contactData";
import { RevealHeading } from "@/components/site/RevealHeading";

export const metadata: Metadata = { title: "Contact | ATM Join" };

export default function ContactPage() {
  return (
    <>
      <section className="border-b border-(--band-edge) bg-(--band) px-6 py-16 text-(--on-dark) sm:px-8 sm:py-20 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <nav aria-label="Breadcrumb" className="text-sm text-(--on-dark)/70">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="nd-sub hover:text-(--on-dark)">
                  Home
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link href="/guide" className="nd-sub hover:text-(--on-dark)">
                  Guide
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-(--on-dark)">
                Contact
              </li>
            </ol>
          </nav>
          <RevealHeading
            as="h1"
            className="mt-6 font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl"
            text="Contact"
          />
          <p className="mt-4 max-w-2xl text-base text-(--on-dark)/80 sm:text-lg">
            Get in touch with the right team.
          </p>
        </div>
      </section>

      <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
        <div className="mx-auto max-w-7xl">
          <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight sm:text-4xl">
            Before you contact us
          </h2>
          <p className="mt-2 text-(--muted)">The fastest answers are often already on the site.</p>
          <ul className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {BEFORE_CONTACT.map((l) => {
              const Icon = l.icon;
              return (
                <li key={l.title}>
                  <Link
                    href={l.href}
                    className="nd-track-card group flex h-full items-center gap-4 border border-(--line) bg-(--bg) p-5"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-(--accent) text-(--on-accent)">
                      <Icon size={20} aria-hidden />
                    </span>
                    <span className="flex-1">
                      <span className="block font-(family-name:--font-rajdhani) text-2xl font-bold uppercase leading-none tracking-tight">
                        {l.title}
                      </span>
                      <span className="mt-1 block text-sm text-(--muted)">{l.text}</span>
                    </span>
                    <ArrowRight
                      size={20}
                      aria-hidden
                      className="shrink-0 transition-transform group-hover:translate-x-1"
                    />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <ContactMain />
      <ServiceContacts />

      <section className="border-t border-(--line) px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="mx-auto max-w-4xl space-y-12">
          <RequirementGroup group={MESSAGE_CHECKLIST} variant="advice" />

          <div>
            <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
              Response times and other help
            </h2>
            <p className="mt-3 max-w-xl text-(--muted)">
              We reply as soon as we can, usually within a few working days. If you need this site in a different format, read our{" "}
              <Link href="/accessibility" className="nd-sub font-semibold text-(--fg)">
                accessibility statement
              </Link>
              , and see how we handle your information in the{" "}
              <Link href="/privacy" className="nd-sub font-semibold text-(--fg)">
                privacy policy
              </Link>
              .
            </p>
          </div>
        </div>
      </section>

      <ApplyStrip />
    </>
  );
}
