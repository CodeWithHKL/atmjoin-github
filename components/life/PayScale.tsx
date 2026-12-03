"use client";

import { useState } from "react";
import { BRANCHES } from "../branches/data";
import { PAY_SCALE } from "./payRanks";
import type { PayTrack } from "./payRanks";

const TRACK_OPTIONS: { id: PayTrack; label: string }[] = [
  { id: "officer", label: "Officer" },
  { id: "enlistment", label: "Enlistment" },
];

// Pay by rank: toggle Officer / Enlistment, pick a branch, read the table (junior to senior)
export function PayScale() {
  const [track, setTrack] = useState<PayTrack>("officer");
  const [slug, setSlug] = useState<(typeof BRANCHES)[number]["slug"]>("army");
  const branch = BRANCHES.find((b) => b.slug === slug) ?? BRANCHES[0];
  const rows = PAY_SCALE[branch.slug][track];
  // No unpublished amounts are shown: the salary column appears only once figures are filled in
  const hasPay = rows.some((r) => r.salary);

  return (
    <div className="mt-6 border border-(--line) bg-(--bg) p-4 sm:p-6">
      <h3 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
        {hasPay ? "Pay scale by rank" : "Ranks, junior to senior"}
      </h3>
      <p className="mt-1 text-sm text-(--muted)">
        Choose a track and a service. Your pay is set by your rank and grade, and grows with years of
        service and allowances.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div role="group" aria-label="Track" className="inline-flex border border-(--fg)">
          {TRACK_OPTIONS.map((o) => (
            <button
              key={o.id}
              type="button"
              aria-pressed={track === o.id}
              onClick={() => setTrack(o.id)}
              className={`px-4 py-2 text-sm font-bold uppercase tracking-wider transition-colors ${
                track === o.id ? "bg-(--fg) text-(--bg)" : "hover:bg-(--sub)"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>

        <div role="group" aria-label="Service" className="flex flex-wrap gap-2">
          {BRANCHES.map((b) => {
            const on = b.slug === slug;
            return (
              <button
                key={b.slug}
                type="button"
                aria-pressed={on}
                onClick={() => setSlug(b.slug)}
                className="border-2 px-3.5 py-1.5 text-sm font-bold transition-colors"
                style={{
                  borderColor: b.accent,
                  backgroundColor: on ? b.accent : "transparent",
                  color: on ? b.onAccent : "inherit",
                }}
              >
                {b.name}
              </button>
            );
          })}
        </div>
      </div>

      <table className="mt-5 hidden w-full border-collapse text-left md:table">
        <caption className="sr-only">{`${branch.name} ${track} ${hasPay ? "pay by rank" : "ranks"}`}</caption>
        <thead>
          <tr>
            <th
              scope="col"
              className="border border-(--line) border-t-4 p-3 text-sm font-bold uppercase tracking-wider text-(--muted)"
              style={{ borderTopColor: branch.accent }}
            >
              Rank
            </th>
            {hasPay && (
              <th
                scope="col"
                className="border border-(--line) border-t-4 p-3 text-sm font-bold uppercase tracking-wider text-(--muted)"
                style={{ borderTopColor: branch.accent }}
              >
                Salary
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.rank}>
              <th scope="row" className="border border-(--line) p-3 font-semibold">
                {r.rank}
                {r.local && <span className="ml-2 font-normal text-(--muted)">{r.local}</span>}
              </th>
              {hasPay && <td className="border border-(--line) p-3">{r.salary}</td>}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="mt-5 divide-y divide-(--line) border border-(--line) md:hidden">
        {rows.map((r) => (
          <li key={r.rank} className="p-3">
            <p className="font-semibold">
              {r.rank}
              {r.local && <span className="ml-2 font-normal text-(--muted)">{r.local}</span>}
            </p>
            {hasPay && <p className="mt-1">{r.salary}</p>}
          </li>
        ))}
      </ul>

      <p className="mt-4 text-sm text-(--muted)">
        Specialists join at an entry rank set by their role, so use the Officer or Enlistment table
        that matches your role.
      </p>
    </div>
  );
}
