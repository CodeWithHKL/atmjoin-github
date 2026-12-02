import Link from "next/link";

// A plain GET form so every search has a shareable URL; the hidden field keeps the active filter. Submitting
// leaves out `page`, so a new search always starts on page 1.
export function IntakeSearchForm({
  basePath,
  query,
  filterName,
  filterValue,
  label,
  buttonLabel,
  clearLabel,
}: {
  basePath: string;
  query: string;
  filterName: string;
  filterValue: string;
  label: string;
  buttonLabel: string;
  clearLabel: string;
}) {
  const clearParams = new URLSearchParams();
  if (filterValue) clearParams.set(filterName, filterValue);
  const clearSuffix = clearParams.toString();
  return (
    <form action={basePath} role="search" className="flex flex-wrap items-end gap-3">
      {filterValue && <input type="hidden" name={filterName} value={filterValue} />}
      <div className="min-w-60 flex-1 sm:max-w-md">
        <label htmlFor="intake-search" className="block text-sm font-semibold">
          {label}
        </label>
        <input
          id="intake-search"
          name="q"
          type="search"
          defaultValue={query}
          maxLength={80}
          autoComplete="off"
          className="mt-1.5 w-full border border-(--line) bg-(--bg) px-3 py-2 text-base"
        />
      </div>
      <button type="submit" className="nd-btn-wipe font-(family-name:--font-rajdhani)">
        <span>{buttonLabel}</span>
      </button>
      {query && (
        <Link
          href={`${basePath}${clearSuffix ? `?${clearSuffix}` : ""}`}
          className="nd-sub py-2 text-sm font-semibold"
        >
          {clearLabel}
        </Link>
      )}
    </form>
  );
}
