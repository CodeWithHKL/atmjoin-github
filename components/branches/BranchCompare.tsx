import Image from "next/image";
import { BRANCHES } from "./data";
import type { BranchInfo } from "./data";

const ROWS: { label: string; value: (b: BranchInfo) => string }[] = [
  { label: "Domain", value: (b) => b.domain },
  { label: "Where you serve", value: (b) => b.where },
  { label: "Typical roles", value: (b) => b.roles.join(", ") },
  { label: "Tracks", value: (b) => b.tracks.join(", ") },
];

// Table from md up; one stacked card per branch on mobile
export function BranchCompare() {
  return (
    <section className="border-t border-(--line) bg-(--sub) px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            At a glance
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            The three services side by side.
          </p>
        </header>

        <table className="hidden w-full border-collapse bg-(--bg) text-left md:table">
          <thead>
            <tr>
              <td className="border border-(--line) p-4" />
              {BRANCHES.map((b) => (
                <th
                  key={b.slug}
                  scope="col"
                  className="border border-(--line) border-t-4 p-4 font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight"
                  style={{ borderTopColor: b.accent }}
                >
                  <span className="flex items-center gap-3">
                    <Image
                      src={b.logo.src}
                      alt=""
                      width={b.logo.width}
                      height={b.logo.height}
                      className="h-12 w-auto shrink-0"
                    />
                    {b.name}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => (
              <tr key={r.label}>
                <th
                  scope="row"
                  className="w-44 border border-(--line) p-4 align-top font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)"
                >
                  {r.label}
                </th>
                {BRANCHES.map((b) => (
                  <td
                    key={b.slug}
                    className="border border-(--line) p-4 align-top text-sm lg:text-base"
                  >
                    {r.value(b)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        <ul className="grid gap-4 md:hidden">
          {BRANCHES.map((b) => (
            <li
              key={b.slug}
              className="border border-(--line) border-t-4 bg-(--bg) p-5"
              style={{ borderTopColor: b.accent }}
            >
              <h3 className="flex items-center gap-3 font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight">
                <Image
                  src={b.logo.src}
                  alt=""
                  width={b.logo.width}
                  height={b.logo.height}
                  className="h-12 w-auto shrink-0"
                />
                {b.name}
              </h3>
              <dl className="mt-3 space-y-3 text-sm">
                {ROWS.map((r) => (
                  <div key={r.label}>
                    <dt className="font-(family-name:--font-rajdhani) text-xs font-bold uppercase tracking-widest text-(--muted)">
                      {r.label}
                    </dt>
                    <dd className="mt-0.5">{r.value(b)}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
