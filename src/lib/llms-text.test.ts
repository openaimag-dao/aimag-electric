import { describe, expect, it } from "vitest";

import { focusGroups, liveFocusGroups } from "@/config/focus-groups";
import { industrialCablePages } from "@/config/industrial-cable-pages";
import { productLandings } from "@/config/product-landings";
import { siteConfig } from "@/config/site";
import { buildLlmsText } from "@/lib/llms-text";

const landings = productLandings.map(({ slug, name, note }) => ({ slug, name, note, count: 5 }));

describe("focus groups", () => {
  it("link only to pages that exist", () => {
    const known = new Set([
      "/kabeli-sip",
      "/kabeli-vvg-avvg",
      ...productLandings.map((l) => `/produkciya/${l.slug}`),
      ...industrialCablePages.map((p) => `/promyshlennye-kabeli/${p.slug}`),
    ]);
    for (const { href } of focusGroups.flatMap((g) => g.links)) expect(known).toContain(href);
  });

  it("hide product families without a page", () => {
    const hrefs = liveFocusGroups(["traversy-tm"]).flatMap((g) => g.links.map((l) => l.href));
    expect(hrefs).toContain("/produkciya/traversy-tm");
    expect(hrefs).toContain("/kabeli-sip");
    expect(hrefs).not.toContain("/produkciya/stojki-sv");
  });
});

describe("buildLlmsText", () => {
  const text = buildLlmsText({
    focus: liveFocusGroups(landings.map((l) => l.slug)),
    landings,
    categories: [
      { slug: "kabel-provod", title: "Кабель и провод" },
      { slug: "avtomaty", title: "Автоматические выключатели" },
    ],
  });

  it("states contacts and lists every family once", () => {
    expect(text).toContain(siteConfig.contacts.phone);
    for (const { slug } of landings) {
      expect(text.split(`${siteConfig.url}/produkciya/${slug})`)).toHaveLength(2);
    }
    expect(text.split("cat=kabel-provod)")).toHaveLength(2);
    expect(text).toContain("cat=avtomaty)");
  });
});
