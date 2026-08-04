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

export function pageWindow(page: number, pageSize: number = PAGE_SIZE): { skip: number; take: number } {
  return { skip: (page - 1) * pageSize, take: pageSize };
}

export function buildPage<T>(items: T[], total: number, page: number, pageSize: number = PAGE_SIZE): Page<T> {
  return { items, page, pageSize, total, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}
