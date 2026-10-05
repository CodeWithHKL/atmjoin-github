import { z } from "zod";

export const PAGE_SIZE = 20;

export const pageParamSchema = z.coerce.number().int().min(1).max(10_000).catch(1);

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  pageCount: number;
}

export function pageWindow(
  page: number,
  pageSize: number = PAGE_SIZE,
): { skip: number; take: number } {
  return { skip: (page - 1) * pageSize, take: pageSize };
}

export function buildPage<T>(
  items: T[],
  total: number,
  page: number,
  pageSize: number = PAGE_SIZE,
): Page<T> {
  return { items, page, pageSize, total, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Which rows a page shows, counted from 1, for "Showing 21 to 40 of 45". Empty results give 0 to 0. */
export function resultRange(page: Pick<Page<unknown>, "page" | "pageSize" | "total" | "items">): {
  from: number;
  to: number;
  total: number;
} {
  if (page.total === 0 || page.items.length === 0) return { from: 0, to: 0, total: page.total };
  const from = (page.page - 1) * page.pageSize + 1;
  return { from, to: from + page.items.length - 1, total: page.total };
}

const FEW_PAGES = 7;
const WINDOW = 5;

/**
 * The page links to draw: every page when there are few, otherwise the first page, the last page and a window of
 * five around the current one, with "gap" where pages are hidden. A gap that would hide a single page shows that
 * page instead, so an ellipsis never stands for just one number.
 */
export function pageNumbers(page: number, pageCount: number): (number | "gap")[] {
  if (pageCount <= FEW_PAGES) return Array.from({ length: pageCount }, (_, index) => index + 1);

  // Keep the window the same width at the ends, so the pager does not jump as you move through the list
  const start = Math.max(1, Math.min(page - 2, pageCount - (WINDOW - 1)));
  const shown = new Set([1, pageCount, ...Array.from({ length: WINDOW }, (_, index) => start + index)]);
  const sorted = [...shown].sort((a, b) => a - b);

  const result: (number | "gap")[] = [];
  sorted.forEach((number, index) => {
    const previous = sorted[index - 1];
    if (previous !== undefined && number - previous === 2) result.push(previous + 1);
    else if (previous !== undefined && number - previous > 2) result.push("gap");
    result.push(number);
  });
  return result;
}
