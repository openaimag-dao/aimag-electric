import { describe, expect, it } from "vitest";

import { adminTableQueryToParams, parseAdminTableQuery, searchWords } from "./table-url";

describe("admin table URL", () => {
  it("parses q and page, falling back to page 1 on junk", () => {
    expect(parseAdminTableQuery(new URLSearchParams("q=%20ввг%20&page=3"))).toEqual({
      q: "ввг",
      page: 3,
    });
    for (const page of ["0", "-1", "abc", "1.5", "99999999999"])
      expect(parseAdminTableQuery(new URLSearchParams({ page })).page).toBe(1);
  });

  it("writes only what differs from the default", () => {
    expect(adminTableQueryToParams({ q: "", page: 1 }).toString()).toBe("");
    expect(adminTableQueryToParams({ q: "ввг 3", page: 2 }).toString()).toBe(
      "q=%D0%B2%D0%B2%D0%B3+3&page=2"
    );
  });

  it("splits the search into words", () => {
    expect(searchWords("  кабель   ввг ")).toEqual(["кабель", "ввг"]);
  });
});
