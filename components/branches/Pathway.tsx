import Image from "next/image";
import type { BranchInfo } from "./data";

// Training and career path: photo on one side, numbered steps on the other
export function Pathway({ branch: b }: { branch: BranchInfo }) {
  return (
    <section className="border-t border-(--line) px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="relative aspect-[4/3] overflow-hidden bg-(--on-light)">
          <Image
            src={b.pathwayImage}
            alt={b.pathwayAlt}
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-1.5"
            style={{ backgroundColor: b.accent }}
          />
        </div>

        <div>
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            Training and career path
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            {`Every ${b.name} career starts with training, then grows from your first posting.`}
          </p>

          <ol className="mt-8 space-y-6">
            {b.pathway.map((step, i) => (
              <li key={step.title} className="flex gap-5">
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center font-(family-name:--font-rajdhani) text-2xl font-bold"
                  style={{ backgroundColor: b.accent, color: b.onAccent }}
                >
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-sm text-(--muted) sm:text-base">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
