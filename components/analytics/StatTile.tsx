// One headline number with its label. The number is real text, so screen readers and copy-paste both work.
export function StatTile({ label, value, note }: { label: string; value: number | string; note?: string }) {
  return (
    <div className="border border-(--line) p-4">
      <dt className="text-xs font-bold uppercase tracking-wider text-(--muted)">{label}</dt>
      <dd className="mt-1 font-(family-name:--font-rajdhani) text-4xl font-bold leading-none">{value}</dd>
      {note && <dd className="mt-1 text-sm text-(--muted)">{note}</dd>}
    </div>
  );
}

export function StatTiles({ children }: { children: React.ReactNode }) {
  return <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{children}</dl>;
}
