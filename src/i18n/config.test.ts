import { describe, expect, it } from "vitest";

import { localeFromPath, localePath, switchPath, translatedAlternates } from "@/i18n/config";

describe("language URLs", () => {
  it("reads the language from the path only", () => {
    expect(localeFromPath("/kk")).toBe("kk");
    expect(localeFromPath("/kk/dostavka")).toBe("kk");
    expect(localeFromPath("/")).toBe("ru");
    expect(localeFromPath("/en/dostavka")).toBe("en");
    expect(localeFromPath("/kkk")).toBe("ru");
    expect(localeFromPath("/english")).toBe("ru");
  });

  it("switches to the same page, or to the homepage when there is no translation", () => {
    expect(switchPath("/", "kk")).toBe("/kk");
    expect(switchPath("/dostavka", "kk")).toBe("/kk/dostavka");
    expect(switchPath("/catalog/x", "kk")).toBe("/kk");
    expect(switchPath("/kk", "ru")).toBe("/");
    expect(switchPath("/kk/dostavka", "ru")).toBe("/dostavka");
    expect(switchPath("/kk/unknown", "ru")).toBe("/");
    expect(switchPath("/kk/dostavka", "en")).toBe("/en/dostavka");
    expect(switchPath("/en", "kk")).toBe("/kk");
    expect(switchPath("/catalog/x", "ru")).toBe("/catalog/x");
  });

  it("gives every language the same hreflang set and their own canonical", () => {
    const ru = translatedAlternates("/oplata", "ru");
    const kk = translatedAlternates("/oplata", "kk");
    expect(ru.languages).toEqual(kk.languages);
    expect(ru.languages).toEqual({
      ru: "/oplata",
      kk: "/kk/oplata",
      en: "/en/oplata",
      "x-default": "/oplata",
    });
    expect([ru.canonical, kk.canonical]).toEqual(["/oplata", localePath("/oplata", "kk")]);
  });
});
