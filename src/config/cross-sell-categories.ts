/**
 * Which category a product's category is typically bought alongside, for
 * the "С этим покупают" section on the product page. Deliberately
 * rule-based rather than mined from order history — order volume so far is
 * too small for co-occurrence stats to be reliable, and a wrong statistical
 * pairing is worse than a conservative, explainable one. Only pairs with a
 * clear, real installation relationship (e.g. cable needs lugs/clips) are
 * listed; see category-seo.ts for what each slug actually covers.
 */
export type CrossSellPair = string | { slug: string; match: RegExp };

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
const PANEL_SWITCHGEAR = /пускател|контактор|рубильник|вр32|блок вспом/i;

export const CROSS_SELL_CATEGORIES: Record<string, CrossSellPair[]> = {
  // Only lugs/sleeves/fittings of a matching section (see cross-sell-fit.ts);
  // fasteners and protection devices were too generic next to a cable.
  "kabel-provod": ["kabelnaya-armatura"],
  "kabelnaya-armatura": ["kabel-provod"],
  "armatura-sip": ["kabel-provod"],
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
