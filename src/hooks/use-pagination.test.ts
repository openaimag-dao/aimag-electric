import { describe, expect, it } from "vitest";

import { pageSlice } from "./use-pagination";

const items = Array.from({ length: 120 }, (_, i) => i);

describe("pageSlice", () => {
  it("slices the rows into pages of 50", () => {
    expect(pageSlice(items, 1)).toEqual({ page: 1, pageCount: 3, pageItems: items.slice(0, 50) });
    expect(pageSlice(items, 3).pageItems).toEqual(items.slice(100));
  });

  it("clamps a page past the end (the list shrank after a search)", () => {
    expect(pageSlice(items.slice(0, 10), 3)).toEqual({
      page: 1,
      pageCount: 1,
      pageItems: items.slice(0, 10),
    });
    expect(pageSlice([], 2)).toEqual({ page: 1, pageCount: 1, pageItems: [] });
  });
});
