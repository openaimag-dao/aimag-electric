import { describe, it, expect } from "vitest";
import { formatKzPhone, normalizePhone } from "./phone";

describe("normalizePhone", () => {
  it("folds +7, 8, and bare 7 prefixes to the same subscriber number", () => {
    expect(normalizePhone("+7 701 234 56 78")).toBe(normalizePhone("8 701 234 56 78"));
    expect(normalizePhone("8 701 234 56 78")).toBe(normalizePhone("87012345678"));
  });
  it("ignores spacing, dashes, and parens", () => {
    expect(normalizePhone("+7 (701) 234-56-78")).toBe(normalizePhone("+77012345678"));
  });
  it("returns null when there aren't enough digits for a real number", () => {
    expect(normalizePhone("123")).toBeNull();
    expect(normalizePhone("")).toBeNull();
  });
  it("returns the last 10 digits", () => {
    expect(normalizePhone("+77012345678")).toBe("7012345678");
  });
});

describe("formatKzPhone", () => {
  it("formats complete Kazakhstan numbers however they were typed", () => {
    for (const raw of ["87012345678", "7012345678", "+7(701)234-56-78", "7 701 234 5678"]) {
      expect(formatKzPhone(raw)).toBe("+7 701 234 56 78");
    }
    expect(formatKzPhone("87252521234")).toBe("+7 725 252 12 34");
  });

  it("leaves short, foreign or annotated numbers as typed", () => {
    for (const raw of ["7012", "52-12-34", "+998 90 123 45 67", "+7 701 234 56 78 доб. 12", ""]) {
      expect(formatKzPhone(raw)).toBe(raw);
    }
  });
});
