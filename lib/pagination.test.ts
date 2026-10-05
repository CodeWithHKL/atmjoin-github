import { describe, expect, it } from "vitest";
import { buildPage, pageNumbers, pageWindow, resultRange } from "./pagination";

const page = (items: number, pageNumber: number, total: number, pageSize = 20) =>
  buildPage(
    Array.from({ length: items }, (_, index) => index),
    total,
    pageNumber,
    pageSize,
  );

describe("resultRange", () => {
  it("counts the rows of a full first page", () => {
    expect(resultRange(page(20, 1, 45))).toEqual({ from: 1, to: 20, total: 45 });
  });

  it("counts a later page and a short last page", () => {
    expect(resultRange(page(20, 2, 45))).toEqual({ from: 21, to: 40, total: 45 });
    expect(resultRange(page(5, 3, 45))).toEqual({ from: 41, to: 45, total: 45 });
  });

  it("uses the page size given, not the default", () => {
    expect(resultRange(page(12, 2, 30, 12))).toEqual({ from: 13, to: 24, total: 30 });
  });

  it("reports nothing for no results, or a page past the end", () => {
    expect(resultRange(page(0, 1, 0))).toEqual({ from: 0, to: 0, total: 0 });
    expect(resultRange(page(0, 9, 45))).toEqual({ from: 0, to: 0, total: 45 });
  });
});

describe("pageWindow", () => {
  it("skips the earlier pages", () => {
    expect(pageWindow(3, 20)).toEqual({ skip: 40, take: 20 });
  });
});

describe("pageNumbers", () => {
  it("shows every page when there are few", () => {
    expect(pageNumbers(1, 1)).toEqual([1]);
    expect(pageNumbers(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("windows the start, middle and end of a long list", () => {
    expect(pageNumbers(1, 59)).toEqual([1, 2, 3, 4, 5, "gap", 59]);
    expect(pageNumbers(30, 59)).toEqual([1, "gap", 28, 29, 30, 31, 32, "gap", 59]);
    expect(pageNumbers(58, 59)).toEqual([1, "gap", 55, 56, 57, 58, 59]);
    expect(pageNumbers(59, 59)).toEqual([1, "gap", 55, 56, 57, 58, 59]);
  });

  it("shows a single hidden page instead of an ellipsis", () => {
    expect(pageNumbers(5, 9)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(pageNumbers(4, 12)).toEqual([1, 2, 3, 4, 5, 6, "gap", 12]);
    expect(pageNumbers(7, 11)).toEqual([1, "gap", 5, 6, 7, 8, 9, 10, 11]);
    expect(pageNumbers(7, 12)).toEqual([1, "gap", 5, 6, 7, 8, 9, "gap", 12]);
  });

  it("always includes the current page, the first and the last", () => {
    for (let page = 1; page <= 20; page += 1) {
      const numbers = pageNumbers(page, 20);
      expect(numbers).toContain(page);
      expect(numbers[0]).toBe(1);
      expect(numbers.at(-1)).toBe(20);
      expect(numbers.length).toBeLessThanOrEqual(9);
    }
  });
});
