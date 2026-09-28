export function CountList({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <div>
      <h4 className="font-(family-name:--font-rajdhani) text-lg font-bold uppercase tracking-wide">{title}</h4>
      <dl className="mt-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 border-b border-(--line) py-2">
            <dt className="text-(--muted)">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
