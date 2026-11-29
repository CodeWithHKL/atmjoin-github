import type { ReactNode } from "react";

// Label and value rows, the way the admin pages list an account's or an intake's facts
export function FactList({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="mt-4 border-t border-(--line)">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-(--line) py-3"
        >
          <dt className="text-(--muted)">{row.label}</dt>
          <dd className="text-right font-semibold">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
