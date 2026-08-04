import { TRACKS } from "./tracks";
import type { Track } from "./tracks";

const ROWS: { label: string; value: (t: Track) => string }[] = [
  { label: "Who it is for", value: (t) => t.forWho },
  { label: "Entry level", value: (t) => t.entry },
  { label: "Training", value: (t) => t.training },
  { label: "Typical roles", value: (t) => t.roles.join(", ") },
  { label: "You start as", value: (t) => t.start },
];

// Table from md up; one stacked card per track on mobile
export function TrackCompare() {
  return (
    <section className="border-t border-(--line) bg-(--sub) px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            Compare the tracks
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            The three tracks side by side. Exact requirements are on the Eligibility pages.
          </p>
        </header>

        <table className="hidden w-full border-collapse bg-(--bg) text-left md:table">
          <thead>
            <tr>
              <td className="border border-(--line) p-4" />
              {TRACKS.map((t) => (
                <th
                  key={t.id}
                  scope="col"
                  className="border border-(--line) border-t-4 border-t-(--accent) p-4 font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight"
                >
                  {t.name}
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
                {TRACKS.map((t) => (
                  <td
                    key={t.id}
                    className="border border-(--line) p-4 align-top text-sm lg:text-base"
                  >
                    {r.value(t)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        <ul className="grid gap-4 md:hidden">
          {TRACKS.map((t) => (
            <li
              key={t.id}
              className="border border-(--line) border-t-4 border-t-(--accent) bg-(--bg) p-5"
            >
              <h3 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight">
                {t.name}
              </h3>
              <dl className="mt-3 space-y-3 text-sm">
                {ROWS.map((r) => (
                  <div key={r.label}>
                    <dt className="font-(family-name:--font-rajdhani) text-xs font-bold uppercase tracking-widest text-(--muted)">
                      {r.label}
                    </dt>
                    <dd className="mt-0.5">{r.value(t)}</dd>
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
