import Link from "next/link";
import { BRANCHES } from "../branches/data";

export interface StoryQuery {
  branch?: string;
}

const KEYS: (keyof StoryQuery)[] = ["branch"];

// Same page with one filter changed; "" clears it
export function storiesHref(q: StoryQuery, key: keyof StoryQuery, value: string) {
  const next: StoryQuery = { ...q, [key]: value || undefined };
  const params = new URLSearchParams();
  for (const k of KEYS) if (next[k]) params.set(k, next[k]);
  const qs = params.toString();
  return qs ? `/life-in-atm/stories?${qs}` : "/life-in-atm/stories";
}

const GROUPS: {
  key: keyof StoryQuery;
  label: string;
  options: { id: string; label: string }[];
}[] = [
  {
    key: "branch",
    label: "Service",
    options: BRANCHES.map((b) => ({ id: b.slug, label: b.name })),
  },
];

// Chips are plain links, so filtering works without client JS and every view has a shareable URL
export function StoryFilters({ query }: { query: StoryQuery }) {
  return (
    <div className="space-y-4">
      {GROUPS.map((g) => (
        <div key={g.key} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <p className="w-20 shrink-0 font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
            {g.label}
          </p>
          <ul className="flex flex-wrap gap-2">
            {[{ id: "", label: "All" }, ...g.options].map((o) => {
              const active = (query[g.key] ?? "") === o.id;
              // A selected service chip takes that service's colour; every other selected chip stays black
              const branch = g.key === "branch" ? BRANCHES.find((b) => b.slug === o.id) : undefined;
              const colour =
                active && branch
                  ? {
                      backgroundColor: branch.accent,
                      borderColor: branch.accent,
                      color: branch.onAccent,
                    }
                  : undefined;
              return (
                <li key={o.id || "all"}>
                  <Link
                    href={storiesHref(query, g.key, o.id)}
                    aria-current={active ? "true" : undefined}
                    style={colour}
                    className={`inline-block border px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                      active
                        ? colour
                          ? ""
                          : "border-(--fg) bg-(--fg) text-(--bg)"
                        : "border-(--line) hover:border-(--fg)"
                    }`}
                  >
                    {o.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
