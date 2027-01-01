import { describe, expect, it } from "vitest";

import { bucketOf, pageGroup, summarize, VITAL_NAMES, VITALS } from "./web-vitals";

describe("pageGroup", () => {
  it.each([
    ["/", "home"],
    ["/kk", "home"],
    ["/en/produkciya/avr", "landing"],
    ["/catalog", "catalog"],
    ["/catalog/kabel-vvg", "product"],
    ["/blog/uzo", "article"],
    ["/kp/secret-token", "order"],
    ["/energy", "other"],
    ["/admin/quality", null],
    ["/login", null],
  ])("%s → %s", (path, group) => expect(pageGroup(path)).toBe(group));
});

describe("ranges", () => {
  it("have Google's limits as edges, and a limit itself is still good", () => {
    for (const name of VITAL_NAMES) {
      expect(VITALS[name].steps).toContain(VITALS[name].good);
      expect(VITALS[name].steps).toContain(VITALS[name].poor);
    }
    expect(bucketOf("LCP", 2500)).toBe(2000);
    expect(bucketOf("LCP", 2501)).toBe(2500);
    expect(bucketOf("CLS", 0)).toBe(0);
    expect(bucketOf("CLS", 0.12)).toBe(100);
    expect(bucketOf("INP", 99_999)).toBe(2000);
  });
});

describe("summarize", () => {
  const row = (bucket: number, count: number, metric = "LCP") => ({
    page: "home",
    device: "phone",
    metric,
    bucket,
    count,
  });
  it("finds the value three visits of four do not exceed", () => {
    expect(summarize([row(1000, 50), row(2000, 50), row(1000, 9, "INP")], "LCP")).toEqual({
      visits: 100,
      p75: 2250,
    });
  });
  it("adds up pages and stays at the edge of the open last range", () => {
    expect(summarize([row(12000, 1), row(12000, 2)], "LCP")).toEqual({ visits: 3, p75: 12000 });
    expect(summarize([], "LCP")).toBeNull();
  });
});
