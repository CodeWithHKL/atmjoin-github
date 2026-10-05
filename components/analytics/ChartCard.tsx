import type { ReactNode } from "react";
import { messages } from "@/lib/messages/en";

const text = messages.recruiter.analytics;

// A chart with its title, a one-line explanation, a text summary for screen readers and a table of the same numbers
export function ChartCard({
  title,
  help,
  summary,
  tableHeaders,
  tableRows,
  accent,
  children,
}: {
  title: string;
  help?: string;
  summary: string;
  tableHeaders: string[];
  tableRows: (string | number)[][];
  /** An optional edge colour, used when a page is about one branch. */
  accent?: string;
  children: ReactNode;
}) {
  return (
    <section className="border border-(--line) p-6" style={accent ? { borderTopColor: accent, borderTopWidth: 4 } : undefined}>
      <h2 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">{title}</h2>
      {help && <p className="mt-1 max-w-2xl text-sm text-(--muted)">{help}</p>}
      <div role="img" aria-label={summary} className="mt-4">
        {children}
      </div>
      <details className="mt-4">
        <summary className="cursor-pointer text-sm font-bold uppercase tracking-wider">{text.viewTable}</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-96 text-left text-sm">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr className="border-b border-(--line)">
                {tableHeaders.map((header) => (
                  <th key={header} scope="col" className="py-2 pr-4 font-semibold">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row) => (
                <tr key={String(row[0])} className="border-b border-(--line)">
                  {row.map((cell, index) =>
                    index === 0 ? (
                      <th key={`${row[0]}-${tableHeaders[index]}`} scope="row" className="py-2 pr-4 font-normal">
                        {cell}
                      </th>
                    ) : (
                      <td key={`${row[0]}-${tableHeaders[index]}`} className="py-2 pr-4 tabular-nums">
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
