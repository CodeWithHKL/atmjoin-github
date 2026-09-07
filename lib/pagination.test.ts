import { describe, expect, it } from "vitest";
import { buildPage, pageWindow, resultRange } from "./pagination";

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
