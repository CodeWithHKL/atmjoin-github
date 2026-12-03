import Link from "next/link";
import { SPECIALIST_ROLES } from "./data";

export function CareerFields() {
  return (
    <section id="specialist-roles" className="scroll-mt-24 border-t border-(--line) px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            Specialist roles
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            Have a professional skill? These are some of the roles Specialist intakes recruit for.
          </p>
        </header>

        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SPECIALIST_ROLES.map((r) => {
            const Icon = r.icon;
            return (
              <li key={r.id}>
                <Link
                  href={`/careers/intakes?track=specialist`}
                  className="nd-track-card flex h-full flex-col border border-(--line) bg-(--bg) p-6"
                >
                  <span className="flex h-12 w-12 items-center justify-center bg-(--accent) text-(--on-accent)">
                    <Icon size={22} aria-hidden />
                  </span>
                  <h3 className="mt-5 font-(family-name:--font-rajdhani) text-2xl font-bold uppercase leading-tight tracking-tight">
                    {r.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-(--muted) sm:text-base">
                    {r.text}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
