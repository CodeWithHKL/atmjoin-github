import Link from "next/link";
import { TRACKS } from "../careers/tracks";

// What this portal checks; the figures themselves are set on each intake, so every track reads the same here
const ROWS = [
  {
    label: "Medical standard",
    text: "A minimum height and a BMI range, set by each intake and checked at the Medical stage.",
  },
  {
    label: "Fitness benchmark",
    text: "A 2.4 km run, push-ups and sit-ups, with benchmarks for men and women set by each intake.",
  },
];

// Table from md up; one stacked card per track on mobile.
export function StandardsByTrack() {
  return (
    <section className="border-t border-(--line) py-8">
      <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
        Standards by track
      </h2>
      <p className="mt-3 max-w-xl text-(--muted)">
        The standards can differ between tracks. Each track page lists its own requirements.
      </p>

      <table className="mt-5 hidden w-full border-collapse bg-(--bg) text-left md:table">
        <thead>
          <tr>
            <td className="border border-(--line) p-3" />
            {TRACKS.map((t) => (
              <th
                key={t.id}
                scope="col"
                className="border border-(--line) border-t-4 border-t-(--accent) p-3 font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-tight"
              >
                <Link
                  href={`/eligibility/${t.id}`}
                  className="underline decoration-transparent underline-offset-4 hover:decoration-current"
                >
                  {t.name}
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.label}>
              <th
                scope="row"
                className="w-40 border border-(--line) p-3 align-top font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)"
              >
                {r.label}
              </th>
              {TRACKS.map((t) => (
                <td key={t.id} className="border border-(--line) p-3 align-top">
                  {r.text}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="mt-5 grid gap-4 md:hidden">
        {TRACKS.map((t) => (
          <li
            key={t.id}
            className="border border-(--line) border-t-4 border-t-(--accent) bg-(--bg) p-4"
          >
            <h3 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
              <Link href={`/eligibility/${t.id}`}>{t.name}</Link>
            </h3>
            <dl className="mt-3 space-y-3 text-sm">
              {ROWS.map((r) => (
                <div key={r.label}>
                  <dt className="font-(family-name:--font-rajdhani) text-xs font-bold uppercase tracking-widest text-(--muted)">
                    {r.label}
                  </dt>
                  <dd className="mt-1">{r.text}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </section>
  );
}
