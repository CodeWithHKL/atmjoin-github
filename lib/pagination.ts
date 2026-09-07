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
