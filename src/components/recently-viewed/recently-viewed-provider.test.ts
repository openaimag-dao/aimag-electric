import { describe, expect, it } from "vitest";

import {
  MAX_RECENTLY_VIEWED,
  mergeIds,
} from "@/components/recently-viewed/recently-viewed-provider";

describe("mergeIds", () => {
  it("keeps the product recorded before hydration in front of the stored trail", () => {
    expect(mergeIds(["new"], ["a", "b"])).toEqual(["new", "a", "b"]);
  });

  it("dedupes and caps the trail", () => {
    const stored = Array.from({ length: 20 }, (_, i) => `p${i}`);
    const merged = mergeIds(["p5"], stored);
    expect(merged[0]).toBe("p5");
    expect(new Set(merged).size).toBe(merged.length);
    expect(merged).toHaveLength(MAX_RECENTLY_VIEWED);
  });
});
