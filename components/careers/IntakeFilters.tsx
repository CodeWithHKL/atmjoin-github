import Link from "next/link";
import { BRANCHES } from "../branches/data";
import { TRACKS } from "./tracks";

export interface IntakeQuery {
  branch?: string;
  track?: string;
  status?: string;
}

const KEYS: (keyof IntakeQuery)[] = ["branch", "track", "status"];

// Same filters on another page of results (page 1 has no ?page)
export function pageHref(q: IntakeQuery, page: number) {
  const params = new URLSearchParams();
  for (const k of KEYS) if (q[k]) params.set(k, q[k]);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/careers/intakes?${qs}` : "/careers/intakes";
}

// Same page with one filter changed; "" clears it
export function intakesHref(q: IntakeQuery, key: keyof IntakeQuery, value: string) {
  const next: IntakeQuery = { ...q, [key]: value || undefined };
  const params = new URLSearchParams();
  for (const k of KEYS) if (next[k]) params.set(k, next[k]);
  const qs = params.toString();
  return qs ? `/careers/intakes?${qs}` : "/careers/intakes";
}

const GROUPS: {
  key: keyof IntakeQuery;
  label: string;
  options: { id: string; label: string }[];
}[] = [
  { key: "branch", label: "Branch", options: BRANCHES.map((b) => ({ id: b.slug, label: b.name })) },
  { key: "track", label: "Track", options: TRACKS.map((t) => ({ id: t.id, label: t.name })) },
  {
    key: "status",
    label: "Status",
    options: [
      { id: "open", label: "Open" },
      { id: "soon", label: "Opening soon" },
      { id: "closed", label: "Closed" },
    ],
  },
];

// Chips are plain links, so filtering works without client JS and every view has a shareable URL
export function IntakeFilters({ query }: { query: IntakeQuery }) {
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
                    href={intakesHref(query, g.key, o.id)}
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
