import Image from "next/image";
import { SERVICE_THEMES } from "./data";

// A taste of service life: one photo and short text per theme, the photo side alternating on desktop
export function ServiceLife() {
  return (
    <section className="border-t border-(--line) bg-(--sub) px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            A taste of service life
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            What it feels like to be part of the ATM.
          </p>
        </header>

        <ul className="space-y-10 lg:space-y-14">
          {SERVICE_THEMES.map((t, i) => (
            <li key={t.title} className="grid items-center gap-6 lg:grid-cols-2 lg:gap-14">
              <div
                className={`relative aspect-[4/3] overflow-hidden bg-(--on-light) ${i % 2 === 1 ? "lg:order-2" : ""}`}
              >
                <Image
                  src={t.image}
                  alt={t.alt}
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  style={{ objectPosition: t.position }}
                  className="object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 h-1.5 bg-(--accent)" />
              </div>
              <div>
                <h3 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight lg:text-5xl">
                  {t.title}
                </h3>
                <p className="mt-4 max-w-xl text-base text-(--muted) sm:text-lg">{t.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
