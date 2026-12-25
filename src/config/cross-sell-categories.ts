/**
 * Which category a product's category is typically bought alongside, for
 * the "С этим покупают" section on the product page. Deliberately
 * rule-based rather than mined from order history — order volume so far is
 * too small for co-occurrence stats to be reliable, and a wrong statistical
 * pairing is worse than a conservative, explainable one. Only pairs with a
 * clear, real installation relationship (e.g. cable needs lugs/clips) are
 * listed; see category-seo.ts for what each slug actually covers.
 */
export type CrossSellPair =
  | string
  | {
      slug: string;
      /** Only candidates whose title matches. */
      match?: RegExp;
      /** Only for products whose title matches. */
      when?: RegExp;
    };

/**
 * Some categories are mixed bags: "Щиты и корпуса" also holds cable trays and
 * door locks, "Электроустановочные" sockets and terminals. Next to a breaker
 * only the enclosures, DIN-rail terminals and ferrules make sense, so those
 * pairs carry a title filter.
 */
// Matched at the start of a word: "пылевлагозащитная коробка" is not a "щит".
const ENCLOSURE = /(?<![а-яё])(щит|щр|щу|щмп|бокс|корпус)/i;
const DIN_TERMINAL = /клемм|din|дин[ -/]|стопор/i;
const FERRULE_OR_MARKING = /(?<![а-яё])(нш|штыр|маркир)/i;
// Low-voltage SIP (СИП-1, -2, -4, -5) hangs on its own clamps and sleeves;
// СИП-3 (20 кВ) needs other fittings, and a house cable needs none of them.
const LOW_VOLTAGE_SIP = /сип-?\s?[1245]/i;
const SIP = /(?<![а-яё])сип/i;
const PANEL_SWITCHGEAR = /пускател|контактор|рубильник|вр32|блок вспом/i;

export const CROSS_SELL_CATEGORIES: Record<string, CrossSellPair[]> = {
  // Only lugs/sleeves/fittings of a matching section (see cross-sell-fit.ts);
  // fasteners and protection devices were too generic next to a cable.
  // SIP wire is aluminium: SIP clamps first, then aluminium lugs (copper ones
  // are dropped by material, see cross-sell-fit.ts).
  "kabel-provod": [{ slug: "armatura-sip", when: LOW_VOLTAGE_SIP }, "kabelnaya-armatura"],
  "kabelnaya-armatura": ["kabel-provod"],
  // An anchor clamp for SIP was shown next to ВВГ 3×2,5 house cable.
  "armatura-sip": [{ slug: "kabel-provod", match: SIP }],
  "izolyatory-armatura": ["vysokovoltnoe", "opory-vl"],
  "opory-vl": ["izolyatory-armatura", "armatura-sip", "kabel-provod"],
  // Bolts, anchors, ladder trays and 4 m bus bars were shown next to a breaker.
  avtomaty: [
    { slug: "shchity-korpusa", match: ENCLOSURE },
    { slug: "elektroustanovochnye", match: DIN_TERMINAL },
    { slug: "kabelnaya-armatura", match: FERRULE_OR_MARKING },
  ],
  "shchity-korpusa": [
    "avtomaty",
    { slug: "kommutatsiya", match: PANEL_SWITCHGEAR },
    { slug: "elektroustanovochnye", match: DIN_TERMINAL },
    "kip",
    "zashchita",
  ],
  "shiny-metall": ["shchity-korpusa", "avtomaty"],
  vysokovoltnoe: ["transformatory", "izolyatory-armatura"],
  transformatory: ["vysokovoltnoe", "kip"],
  kommutatsiya: [{ slug: "shchity-korpusa", match: ENCLOSURE }, "avtomaty"],
  instrument: ["krepezh"],
  krepezh: ["kabel-provod", "avtomaty"],
  zashchita: ["avtomaty", "shchity-korpusa"],
  kip: ["shchity-korpusa", "transformatory"],
  elektroustanovochnye: ["osveshchenie", "kabel-provod"],
  osveshchenie: ["elektroustanovochnye"],
  "szi-gsm": ["avtomaty", "shchity-korpusa"],
};

/** The pairs that apply to one product: `when` is checked against its title. */
export function crossSellPairsFor(
  categorySlug: string,
  title: string
): { slug: string; match?: RegExp }[] {
  return (CROSS_SELL_CATEGORIES[categorySlug] ?? [])
    .map((p) => (typeof p === "string" ? { slug: p } : p))
    .filter((p) => !p.when || p.when.test(title))
    .map(({ slug, match }) => ({ slug, match }));
}
