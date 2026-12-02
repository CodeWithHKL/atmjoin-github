import Image from "next/image";
import type { BranchInfo } from "./data";

// Training and career path: full-bleed branch photo behind numbered steps (trial)
export function Pathway({ branch: b }: { branch: BranchInfo }) {
  return (
    <section className="relative isolate overflow-hidden border-t border-(--band-edge) bg-(--band) px-6 py-16 text-(--on-dark) sm:px-8 lg:px-12 lg:py-24">
      <Image
        src={b.pathwayImage}
        alt={b.pathwayAlt}
        fill
        sizes="100vw"
        className="-z-20 object-cover"
      />
      {/* Heavy scrim keeps the step text readable; it clears toward the photo subject on desktop */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,color-mix(in_srgb,var(--band)_92%,transparent),color-mix(in_srgb,var(--band)_75%,transparent))] lg:bg-[linear-gradient(to_right,color-mix(in_srgb,var(--band)_94%,transparent)_0%,color-mix(in_srgb,var(--band)_82%,transparent)_50%,color-mix(in_srgb,var(--band)_35%,transparent)_100%)]"
      />
      <div
        className="absolute inset-x-0 bottom-0 h-1.5"
        style={{ backgroundColor: b.accent }}
        aria-hidden
      />

      <div className="mx-auto max-w-7xl">
        <div className="max-w-2xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            Training and career path
          </h2>
          <p className="mt-4 text-base text-(--on-dark)/75 sm:text-lg">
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
                  <p className="mt-1 text-sm text-(--on-dark)/75 sm:text-base">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
