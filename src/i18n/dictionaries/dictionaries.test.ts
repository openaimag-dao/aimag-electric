import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { en } from "@/i18n/dictionaries/en";
import { kk } from "@/i18n/dictionaries/kk";
import { quoteSchema } from "@/lib/validations/quote";

const components = path.resolve(__dirname, "../../components");

describe.each([
  ["kk", kk],
  ["en", en],
])("%s dictionary", (_locale, dictionary) => {
  it("covers every literal passed to t()", () => {
    const missing = readdirSync(components, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".tsx"))
      .flatMap((file) => {
        const source = readFileSync(path.join(components, file), "utf8");
        if (!source.includes("useT(")) return [];
        return [...source.matchAll(/\bt\(\s*"([^"]+)"/g)].map((match) => match[1]);
      })
      .filter((text) => !(text in dictionary));
    expect(missing).toEqual([]);
  });

  it("covers the quote form's validation messages", () => {
    const long = "x".repeat(3000);
    const inputs = [
      { company: "", name: "", phone: "", email: "x", message: "" },
      { title: long, company: long, name: long, phone: "abcdefgh", message: long },
      { company: "AB", name: "AB", phone: "+7 705 000 00 00", message: "" },
    ];
    const messages = inputs.flatMap((input) => {
      const result = quoteSchema.safeParse(input);
      return result.success ? [] : result.error.issues.map((issue) => issue.message);
    });
    expect(messages.length).toBeGreaterThan(8);
    expect(messages.filter((message) => !(message in dictionary))).toEqual([]);
  });
});
