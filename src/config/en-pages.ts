import { h2, list, note, ORDER, p, table } from "@/config/en-blocks";
import { enEquipmentPages } from "@/config/en-equipment-pages";
import { enPanelPages } from "@/config/en-panel-pages";
import { enLinePages } from "@/config/en-line-pages";
import type { TranslatedPage } from "@/config/translated-page";
import { sipCurrentRows } from "@/config/wire-tables";

/**
 * English versions of the main pages, served under /en. Facts mirror the Russian
 * page at `path` — when that page changes, change this one too. Designations are
 * given in Latin letters with the Cyrillic marking used in the catalog next to them.
 */

const PHONE = "+7 705 615-17-17";
const ADDRESS = "202 Baiterekov St., Shymkent";

const defaultCta = {
  title: "Have a question?",
  text: "Leave a request and we will reply during business hours.",
  message: "",
};

/** Last change to the English texts: goes to the sitemap, so IndexNow reports the pages as updated. */
export const EN_PAGES_UPDATED = "2026-12-27";

export const enMainPages: TranslatedPage[] = [
  {
    path: "/kabeli-vvg-avvg",
    name: "VVG / AVVG cable",
    title: "VVG and AVVG power cable in Kazakhstan — prices, Shymkent",
    description:
      "VVG (ВВГ) copper and AVVG (АВВГ) aluminium power cable: compare types, see catalog prices and request a quote with delivery across Kazakhstan.",
    h1: "VVG and AVVG power cable in Shymkent",
    intro:
      "VVG (ВВГ) and AVVG (АВВГ) power cable for projects in Kazakhstan. Compare the types and cross-sections, look through the catalog and request prices and supply terms.",
    products: { queries: ["АВВГ", "ВВГ"], href: "/catalog?cat=kabel-provod" },
    content: [
      p(
        "VVG and AVVG are the most common PVC-insulated power cables for fixed installation: in buildings, at industrial sites, for panel feeds and equipment connections. They differ in conductor material, and the versions of each type differ in how they behave in a fire."
      ),
      h2("VVG or AVVG: which to choose"),
      table(
        ["Parameter", "VVG (ВВГ)", "AVVG (АВВГ)"],
        ["Conductor", "copper", "aluminium"],
        ["Conductivity", "higher", "lower: needs a larger cross-section for the same load"],
        ["Price per metre", "higher", "lower"],
        [
          "Typical use",
          "indoor wiring, critical lines",
          "main and incoming lines where the project allows aluminium",
        ]
      ),
      h2("Fire-safety versions"),
      list(
        "VVG / AVVG: basic types. Check whether a version is suitable against the manufacturer's documents and the project.",
        "VVGng / AVVGng (нг): does not spread flame when laid in bundles. The category is shown in the full marking.",
        "VVGng(A)-LS / AVVGng(A)-LS: does not spread flame when laid in bundles, category A, with reduced smoke and gas emission."
      ),
      h2(ORDER),
      list(
        "Full cable type, for example VVGng(A)-LS 3×2.5.",
        "Length in metres.",
        "Delivery city and the date you need it."
      ),
    ],
    faq: [
      {
        q: "Which VVG and AVVG cross-sections are available?",
        a: "Look up the type and cross-section in the catalog. We confirm availability of a specific item when you request a quote.",
      },
      {
        q: "Can I order a cut length instead of a full drum?",
        a: "State the length and the way you want it shipped in the request, and we will check whether it is possible for that item.",
      },
      {
        q: "What is the difference between VVGng and VVGng(A)-LS?",
        a: "The “ng” version is rated not to spread flame when laid in bundles. VVGng(A)-LS adds category A and reduced smoke and gas emission. The project defines the properties you need. These markings do not mean the cable is non-combustible or fire-resistant.",
      },
    ],
    cta: {
      title: "Need cable for a project?",
      text: "Send the specification and we will confirm availability, price and lead time.",
      message: "I need VVG / AVVG cable.\nType and cross-section: \nLength, m: \nDelivery city: ",
    },
  },
  {
    path: "/kabeli-sip",
    name: "SIP overhead cable",
    title: "SIP cable (СИП) — aerial bundled cable in Kazakhstan, prices",
    description:
      "SIP-2, SIP-3 and SIP-4 self-supporting insulated cable for 0.4–20 kV overhead lines, plus fittings. Catalog prices, delivery across Kazakhstan.",
    h1: "SIP self-supporting insulated cable",
    intro:
      "SIP-2, SIP-3 and SIP-4 (СИП) self-supporting insulated cable for 0.4–20 kV overhead lines, also known as aerial bundled cable, and its fittings: anchor and suspension clamps, brackets.",
    products: { queries: ["СИП"], href: "/catalog?cat=kabel-provod&q=СИП" },
    content: [
      p(
        "SIP cable is used for overhead lines and service drops. The types differ in design and voltage class. To buy it you need the full designation from the project and compatible fittings. Even though the cable is insulated, it must not be touched while energised."
      ),
      h2("SIP types"),
      table(
        ["Type", "Design", "Use"],
        [
          "SIP-2 (СИП-2)",
          "insulated cores, insulated supporting neutral",
          "0.4 kV overhead lines, service drops",
        ],
        ["SIP-3 (СИП-3)", "one insulated core", "6–20 kV overhead lines"],
        [
          "SIP-4 (СИП-4)",
          "insulated cores without a supporting neutral",
          "short 0.4 kV overhead lines, service drops",
        ]
      ),
      h2("SIP cross-section and permissible current"),
      table(["Cross-section, mm²", "SIP-2 and SIP-4, A", "SIP-3 for 20 kV, A"], ...sipCurrentRows),
      note(
        "Reference values at an air temperature of 25 °C; the current is lower in hot weather. On long lines voltage drop often defines the cross-section, so the designer makes the final choice."
      ),
      h2("Fittings for SIP cable"),
      list(
        "Anchor clamps hold the cable at end and angle poles.",
        "Suspension clamps hold it at intermediate poles.",
        "Insulation-piercing connectors make a branch without cutting the main line.",
        "Brackets and hooks are mounted on a pole or a building wall."
      ),
      h2(ORDER),
      list(
        "Full cable type, number of cores and cross-section.",
        "Line length in metres.",
        "Whether you need fittings, and the number of poles.",
        "Delivery city."
      ),
    ],
    faq: [
      {
        q: "What is the difference between SIP-2 and SIP-4?",
        a: "SIP-2 has an insulated neutral core that also carries the weight of the cable, so it is used on long 0.4 kV sections. SIP-4 has no separate supporting core and is used for short branches and service entries.",
      },
      {
        q: "Does SIP cable need special fittings?",
        a: "Yes. Anchor clamps, suspension clamps and piercing connectors for SIP are designed for insulated cable and cannot be swapped with fittings for bare conductors.",
      },
      {
        q: "Which SIP cross-sections are available?",
        a: "The most requested phase cross-sections are 16 to 95 mm². Ask a manager to confirm availability of a specific type and size.",
      },
    ],
    cta: {
      title: "Need SIP cable for a project?",
      text: "Send the specification and we will confirm availability, price and lead time.",
      message:
        "I need SIP cable.\nType and cross-section: \nLength, m: \nFittings: \nDelivery city: ",
    },
  },
  {
    path: "/elektromontazh",
    name: "Electrical installation",
    title: "Electrical installation work in Shymkent and Kazakhstan",
    description:
      "Electrical installation in Shymkent and across Kazakhstan: power lines, panels, lighting, earthing and commissioning. Send a request to discuss the scope.",
    h1: "Turnkey electrical installation in Shymkent and across Kazakhstan",
    intro:
      "We take on electrical installation projects of any complexity and discuss the task, the scope of work and the materials with you.",
    content: [
      h2("Types of work"),
      list(
        "Power wiring and cable lines: laying power and control cable, mounting cable trays, ladders and conduits, connecting loads.",
        "Panels and switchgear: assembly and installation of main switchboards, incoming distribution units, lighting and metering panels, connection of circuit breakers and protection devices.",
        "Lighting: working, emergency and street lighting, from wiring to fitting the luminaires.",
        "Earthing and lightning protection: earthing systems, equipotential bonding, lightning protection of buildings and structures.",
        "Commissioning: testing and adjusting the installed equipment before the site is handed over."
      ),
      h2("How to start"),
      list(
        "Tell us about the site, its location and the result you need.",
        "If you have a technical brief or project documents, attach them in later correspondence.",
        "After studying the task, we agree the scope, terms and cost with you."
      ),
    ],
    faq: [
      {
        q: "How is the cost of installation work calculated?",
        a: "It depends on the scope, the complexity of the site and the region. We do not publish fixed rates per square metre or per point. Describe the site in your request and we will prepare an estimate after studying the task.",
      },
      {
        q: "Can I order materials and installation in one request?",
        a: "Yes. List the cable types, panel equipment and scope of work, and we will quote materials and installation together.",
      },
      {
        q: "Which cities do you work in?",
        a: "Our main region is Shymkent, but we accept requests from all over Kazakhstan. Timing and crew are agreed for each project separately.",
      },
      {
        q: "Do I need project documents to send a request?",
        a: "No, a description of the site is enough for a first request. A project or technical brief, if you have one, helps us calculate the scope and cost more accurately.",
      },
    ],
    cta: {
      title: "Discuss electrical installation",
      text: "Leave your contacts and a short description of the site. We reply during business hours.",
      message: "I need electrical installation work.\nType of site: \nCity: \nWhat needs doing: ",
    },
  },
  {
    path: "/dostavka",
    name: "Delivery",
    title: "Delivery of electrical supplies across Kazakhstan",
    description:
      "Delivery of cable and electrical equipment across Kazakhstan by freight carriers. Dispatch from our warehouse in Shymkent, pickup by arrangement.",
    h1: "Delivery",
    intro: "We ship orders across Kazakhstan.",
    content: [
      h2("Delivery by freight carriers"),
      p(
        "We send orders by freight carriers to every region of Kazakhstan: Almaty, Astana, Karaganda, Atyrau, Aktau, Aktobe, Taraz, Turkistan, Kyzylorda, Pavlodar, Oskemen (Ust-Kamenogorsk), Kostanay and other cities. Orders are dispatched from Shymkent."
      ),
      list(
        "If you have a preferred carrier or your own contract with one, we will ship through them.",
        "The delivery cost follows the carrier's rates and depends on weight, volume and destination. A manager gives you the exact cost and time when confirming the order.",
        "Cable is shipped on drums or in coils in line with transport requirements.",
        "Documents travel with the goods: delivery note, invoice and, on request, product data sheets and certificates."
      ),
      h2("Pickup"),
      p(
        `You can collect your order from our warehouse at ${ADDRESS}. Please agree the visit with a manager in advance so that the order is ready.`
      ),
      h2("Delivery times"),
      p(
        "Items in stock are usually handed to the carrier within 1–2 business days after payment is confirmed. Delivery within Kazakhstan usually takes 2–7 business days, depending on the destination and the carrier. Times for items supplied to order are agreed separately."
      ),
    ],
    faq: [
      {
        q: "How much does delivery cost?",
        a: "It depends on the carrier's rates, the weight and volume of the goods and the destination. A manager gives you the exact amount when confirming the order.",
      },
      {
        q: "Can I collect the order myself?",
        a: `Yes, from our warehouse at ${ADDRESS}, by prior arrangement with a manager.`,
      },
    ],
    cta: defaultCta,
  },
  {
    path: "/oplata",
    name: "Payment",
    title: "Payment methods for companies and individuals",
    description:
      "Payment methods: bank transfer for companies and sole traders, Kaspi and bank cards, cash on pickup from the warehouse in Shymkent.",
    h1: "Payment",
    intro: "Convenient payment methods for companies and individual customers.",
    content: [
      h2("Bank transfer (companies and sole traders)"),
      p(
        "This is the main payment method for our business customers. Once the order is agreed we issue an invoice. Goods are dispatched after the payment arrives, unless the contract says otherwise. We provide a full set of accounting documents."
      ),
      h2("Kaspi and bank cards"),
      p(
        "Small orders and individual customers can pay through Kaspi or by bank card. A manager gives you the transfer details when confirming the order."
      ),
      h2("Cash"),
      p("You can pay in cash when you collect the goods from our warehouse in Shymkent."),
      note(`If you need a supply contract or a stamped commercial offer, ask a manager: ${PHONE}.`),
    ],
    faq: [
      {
        q: "How does a company pay for an order?",
        a: "Once the order is agreed we issue an invoice. Goods are dispatched after the payment arrives, unless the contract says otherwise.",
      },
      {
        q: "Can I pay through Kaspi or by card?",
        a: "Yes, for small orders and individual customers. A manager gives you the details when confirming the order.",
      },
    ],
    cta: defaultCta,
  },
  {
    path: "/o-kompanii",
    name: "About us",
    title: "About AIMAG ELECTRIC, electrical supplier in Kazakhstan",
    description:
      "AIMAG ELECTRIC supplies electrical products in Kazakhstan: cable, wire, SIP, accessories, low- and high-voltage equipment for companies across the country.",
    h1: "About us",
    intro: "Electrical products for industrial and construction projects.",
    content: [
      p(
        "AIMAG ELECTRIC is a supplier of electrical products in Kazakhstan. We work with industrial plants, construction and installation companies, energy companies and participants in public procurement."
      ),
      h2("What we supply"),
      p(
        "Our main lines are power cable, wire and SIP overhead cable, cable accessories and joints, low-voltage equipment (circuit breakers, contactors, residual-current devices), high-voltage equipment and installation materials: cable trays, corrugated conduit, HDPE pipes and fasteners."
      ),
      h2("How we work"),
      list(
        "With companies: we issue invoices, prepare quotes and work under supply contracts.",
        "By project: we accept specifications in Excel and PDF, select equivalents and calculate quantities.",
        "Across Kazakhstan: we ship orders by freight carriers to any region.",
        "With documents: papers confirming compliance with technical regulations are provided with the goods on request."
      ),
    ],
    faq: [
      {
        q: "How do I buy against a specification?",
        a: "Send the specification in Excel or PDF. We will select equivalents if needed and calculate the quantities.",
      },
      {
        q: "Where is the company located?",
        a: "The company is registered in Shymkent. We ship orders by freight carriers to any region of Kazakhstan.",
      },
    ],
    cta: defaultCta,
  },
  {
    path: "/kontakty",
    name: "Contacts",
    title: "Contacts — AIMAG ELECTRIC, Shymkent, Kazakhstan",
    description: `Contact AIMAG ELECTRIC: ${ADDRESS}, Kazakhstan. Phone and WhatsApp ${PHONE}. Electrical supplies across Kazakhstan.`,
    h1: "Contacts",
    intro: "Get in touch in the way that suits you.",
    content: [
      table(
        ["Contact", "Details"],
        ["Phone, WhatsApp", PHONE],
        ["E-mail", "sales@aimag.kz"],
        ["Address", `${ADDRESS}, Kazakhstan`],
        ["Business hours", "Mon–Fri, 09:00–18:00"]
      ),
      p("If you want to collect goods from the warehouse, please agree the visit with a manager."),
      h2("For companies"),
      p(
        "Send us a specification or a purchase list and we will prepare a quote and an invoice. We accept requests by phone and through the form on this site."
      ),
    ],
    faq: [],
    cta: defaultCta,
  },
];

/** One page per product family, i.e. per entry of `productLandings`. */
export const enProductPages: TranslatedPage[] = [
  ...enLinePages,
  ...enEquipmentPages,
  ...enPanelPages,
];
