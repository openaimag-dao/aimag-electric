import { cta, h2, list, note, ORDER, p, READ, table } from "@/config/en-blocks";
import type { TranslatedPage } from "@/config/translated-page";
import { pinInsulatorRows, svPoleRows } from "@/config/line-tables";
import { asWireRows, withDecimalPoint } from "@/config/wire-tables";

/** English product-family pages: overhead lines, cable accessories, wire and busbars. */
export const enLinePages: TranslatedPage[] = [
  {
    path: "/produkciya/izolyatory-vl",
    name: "Overhead line insulators",
    title: "Overhead line insulators PS, TF, ShF, ShS — prices, Kazakhstan",
    description:
      "PS-70, PSD and PS-120 suspension insulators, TF-20, ShF-10, ShF-20 and ShS-10 pin insulators: catalog prices and designations explained. Shymkent.",
    h1: "Suspension and pin insulators for overhead lines",
    intro:
      "A pin insulator sits on a pin or hook of the pole, and the conductor is tied to it. Suspension insulators are assembled into a string that holds the conductor on lines with higher loads and voltages.",
    content: [
      h2(READ),
      table(
        ["Designation", "Meaning"],
        ["TF-20 (ТФ-20)", "porcelain pin insulator for lines up to 1 kV"],
        ["ShF-10, ShF-20 (ШФ)", "porcelain pin insulator for 10 and 20 kV"],
        ["ShS-10 (ШС-10)", "glass pin insulator for 10 kV"],
        [
          "PS-70, PS-120 (ПС)",
          "glass suspension insulator; the number is the mechanical load in kN",
        ],
        ["PSD-70 (ПСД-70)", "double-skirt glass suspension insulator for areas with polluted air"],
        ["LK 70/35 (ЛК)", "polymer line insulator, 70 kN, 35 kV"]
      ),
      h2(ORDER),
      list(
        "Line voltage and conductor type.",
        "Insulator type and quantity. For strings, the number of insulators per string in the project.",
        "Whether you need pins, caps, ball eyes, socket eyes and clamps.",
        "Material, if the project specifies it: porcelain, glass or polymer."
      ),
    ],
    faq: [
      {
        q: "How many suspension insulators does a string need?",
        a: "The project defines this: the number depends on the line voltage, insulator type, air pollution and type of pole. Send the specification and we will calculate the total quantity.",
      },
      {
        q: "Can a porcelain insulator be replaced with a glass one?",
        a: "First compare the voltage, mechanical load, creepage distance and fitting dimensions. The designer or the network owner decides on the replacement.",
      },
    ],
    cta: cta("insulators", "Type", "Line voltage"),
  },
  {
    path: "/produkciya/traversy-tm",
    name: "TM crossarms",
    title: "TM-1 to TM-24 crossarms for overhead line poles, Kazakhstan",
    description:
      "Galvanised TM-1 to TM-24 (ТМ) crossarms for 6–10 kV concrete poles, standard design 3.407.1-143. Catalog prices, delivery across Kazakhstan.",
    h1: "TM crossarms for 6–10 kV overhead line poles",
    intro:
      "A crossarm is a steel structure fixed to the pole. It carries the insulators, which keep the conductors at the right distance from each other and from the pole.",
    content: [
      h2("How to choose a crossarm"),
      p(
        "The number after TM (ТМ) is the structure's designation in standard design 3.407.1-143, not its size. Neighbouring numbers are not interchangeable: the shape, the fixing to the pole and the insulator positions differ. Choose the crossarm from the project specification."
      ),
      h2(ORDER),
      list(
        "Crossarm type from the specification and the quantity.",
        "Pole type: SV105, SV110 or other.",
        "Pole function: intermediate, angle, anchor or branch.",
        "Whether you also need pole clamps, stays, insulators and ties."
      ),
      note(
        "No specification? Send the line diagram or a photo of the pole and a manager will tell you which details are missing."
      ),
    ],
    faq: [
      {
        q: "Are TM crossarms galvanised?",
        a: "Yes, the crossarms in the catalog are hot-dip galvanised. If the project requires another coating, state it in the request.",
      },
      {
        q: "Can one TM crossarm be replaced with another?",
        a: "Only with the designer's approval. The number stands for a structure made for a particular type of pole, and the neighbouring number may not fit.",
      },
      {
        q: "How much does a TM crossarm cost?",
        a: "For some types the price per piece is shown in the list on this page. We quote the others on request: the price depends on the type, quantity and delivery city.",
      },
    ],
    cta: cta("TM crossarms", "Type", "Pole type"),
  },
  {
    path: "/produkciya/stojki-sv",
    name: "SV concrete poles",
    title: "SV95, SV105, SV110, SV164 concrete poles — Kazakhstan",
    description:
      "SV95, SV105, SV110 and SV164 (СВ) reinforced concrete poles for 0.4–10 kV overhead lines. How to read the type, catalog prices, delivery.",
    h1: "SV95, SV105, SV110 and SV164 reinforced concrete poles",
    intro:
      "An SV pole is the base of a reinforced concrete support of an overhead line. Crossarms, stays and earthing are fixed to it.",
    content: [
      h2("How to read the type"),
      table(
        ["Part of the type", "Meaning"],
        ["SV (СВ)", "vibrated concrete pole"],
        ["95, 105, 110, 164", "length in decimetres: 9.5, 10.5, 11 and 16.4 m"],
        ["number after the hyphen", "design bending moment, tf·m: the higher, the stronger"]
      ),
      h2("Weight and length of SV poles"),
      table(
        ["Type", "Length, m", "Weight, approx., kg", "Bending moment, tf·m"],
        ...withDecimalPoint(svPoleRows).map(([mark, ...rest]) => [
          mark.replace("СВ", "SV"),
          ...rest,
        ])
      ),
      note(
        "The weight is for reference: it differs slightly between factories. Take the exact weight for the crane and the truck from the pole's data sheet."
      ),
      h2(ORDER),
      list(
        "Full type, for example SV110-5, and the quantity.",
        "Site address and road access: the poles travel on long trailers.",
        "Whether you need unloading by crane.",
        "Crossarms, slabs and stays if you need a complete support."
      ),
    ],
    faq: [
      {
        q: "What is the difference between SV110-3.5 and SV110-5?",
        a: "The length is the same, 11 metres. The strength differs: SV110-5 is designed for a larger bending moment. The line project defines the type you need.",
      },
      {
        q: "How are SV poles delivered in Kazakhstan?",
        a: "On long trailers. The cost depends on the type, quantity and distance and is calculated together with the request.",
      },
    ],
    cta: cta("SV concrete poles", "Type", "Site address", "Unloading by crane"),
  },
  {
    path: "/produkciya/metallokonstrukcii-opor-vl",
    name: "Steel parts for line poles",
    title: "Pole stays, clamps and plates for overhead lines — Shymkent",
    description:
      "OT-4 stays, X-33 and X-42 pole clamps, OG plates, ties, P-3i and ATs-1 slabs, ZP-1 earthing conductors for overhead line poles. Catalog prices.",
    h1: "Stays, clamps, plates and slabs for overhead line poles",
    intro:
      "These parts hold the support together: they fix the crossarm to the pole, brace angle and anchor supports, anchor them in the ground and earth them.",
    content: [
      h2("What each part does"),
      table(
        ["Part", "Purpose"],
        ["OT stays (ОТ), ties", "brace the pole at angle and anchor supports"],
        ["X clamps (Х)", "fix parts of the support to the pole"],
        ["OG plates (ОГ), U bracket (У), B bolts (Б)", "join the parts together"],
        ["P-3i (П-3и) and ATs-1 (АЦ-1) slabs", "anchor the pole and the stay in the ground"],
        ["ZP-1 conductor (ЗП-1)", "earths the metal parts of the support"]
      ),
      h2(ORDER),
      list(
        "Types and quantities from the project specification.",
        "The pole type the parts will be fitted to.",
        "Delivery city and the date you need them."
      ),
    ],
    faq: [
      {
        q: "Can I buy a complete set for a support?",
        a: "Yes. Send the project specification and we will quote poles, crossarms, fasteners, insulators and fittings in one request.",
      },
    ],
    cta: cta("steel parts for overhead line poles", "Types", "Pole type"),
  },
  {
    path: "/produkciya/zazhimy-soedinitelnye-plashechnye",
    name: "Parallel-groove and joint clamps",
    title: "Parallel-groove clamps PA, PS, SOAS sleeves, A2A terminals",
    description:
      "PA and PS parallel-groove clamps, SOAS joint sleeves, OA tap clamps, RAS repair sleeves, A2A and A4A terminals for ACSR conductors: prices and types.",
    h1: "Parallel-groove, joint and terminal clamps",
    intro:
      "These clamps join overhead line conductors, make branches and connect the conductor to equipment terminals at a substation.",
    content: [
      h2(READ),
      table(
        ["Type", "Meaning"],
        ["PA-2-2 (ПА)", "parallel-groove clamp for aluminium and steel-aluminium conductors"],
        ["PS-2-1 (ПС)", "parallel-groove clamp for steel ropes"],
        [
          "SOAS-95-3 (СОАС)",
          "oval joint sleeve for AS (АС) steel-aluminium conductor; 95 is the cross-section in mm²",
        ],
        ["OA-120-1 (ОА)", "tap clamp; 120 is the conductor cross-section in mm²"],
        ["A2A-120, A4A-240 (А2А, А4А)", "terminal clamp with two or four bolt holes"],
        ["RAS-95 (РАС)", "repair sleeve for AS conductor"]
      ),
      h2(ORDER),
      list(
        "Conductor type and cross-section, for example AS-120/19.",
        "Full clamp type including the last digits and letters: 2T and 3T are different versions.",
        "For a terminal clamp, the material and dimensions of the equipment's contact pad."
      ),
    ],
    faq: [
      {
        q: "What is the difference between PA and PS?",
        a: "PA is made for aluminium and steel-aluminium conductors, PS for steel ropes and earth wires.",
      },
      {
        q: "What is the difference between A2A and A4A?",
        a: "The first digit is the number of holes in the contact pad: two for A2A, four for A4A. The second number is the conductor cross-section.",
      },
    ],
    cta: cta("clamps", "Clamp type", "Conductor type and cross-section"),
  },
  {
    path: "/produkciya/zazhimy-natyazhnye-podderzhivayushchie",
    name: "Tension and suspension clamps",
    title: "Tension clamps NB, NS and suspension clamps PGN — prices",
    description:
      "NB-2-6 and NB-3-6 bolted tension clamps, NS compression clamps and PGN suspension clamps for overhead conductors: catalog prices and ordering details.",
    h1: "NB and NS tension clamps, PGN suspension clamps",
    intro:
      "A tension clamp holds the conductor under tension at anchor and end supports. A suspension clamp carries the weight of the conductor at intermediate supports.",
    content: [
      h2("Types"),
      table(
        ["Type", "Purpose"],
        ["NB (НБ)", "bolted tension clamp: bolted plates grip the conductor"],
        ["NS (НС)", "compression tension clamp: the conductor or rope is pressed"],
        ["NKK (НКК)", "wedge tension clamp"],
        ["PGN (ПГН)", "fixed suspension clamp: the conductor is held without slipping"],
        ["PA (РА)", "anchor clamp for self-supporting insulated cable"]
      ),
      h2(ORDER),
      list(
        "Full type with the last letter: NB-2-6, NB-2-6A and NB-2-6AM are different versions.",
        "Conductor type, cross-section and outer diameter.",
        "Quantity and related fittings: ball eyes, socket eyes, links."
      ),
    ],
    faq: [
      {
        q: "How do I choose a clamp for a conductor?",
        a: "By the outer diameter of the conductor and the design tension. Send the conductor type, for example AS-70, and the type of support, and a manager will check which clamp fits.",
      },
      {
        q: "What is the difference between NB and PGN?",
        a: "NB holds a conductor under tension at an anchor support. PGN carries the weight of the conductor at an intermediate one.",
      },
    ],
    cta: cta("tension or suspension clamps", "Clamp type", "Conductor type and cross-section"),
  },
  {
    path: "/produkciya/scepnaya-armatura-vl",
    name: "Insulator string fittings",
    title: "Insulator string fittings: PTM links, SR ball eyes, U1, KGP",
    description:
      "PTM, PRT, PRV and PRR links, SR-7-16 ball eyes, U1 and U2 socket eyes and KGP attachment units for insulator strings: catalog prices and quotes.",
    h1: "String fittings: links, ball eyes, socket eyes and attachment units",
    intro:
      "String fittings join insulators into a string and attach it to the crossarm and to the conductor clamp. All parts of one string are chosen for the same mechanical load.",
    content: [
      h2(READ),
      table(
        ["Type", "Meaning"],
        ["PTM (ПТМ)", "intermediate mounting link"],
        ["PRT (ПРТ)", "intermediate three-lug link"],
        ["PRV (ПРВ)", "intermediate twisted link"],
        ["PRR (ПРР)", "intermediate adjustable link"],
        ["SR-7-16 (СР)", "ball eye; 7 is the 70 kN load class, 16 is the coupling size"],
        ["U1-7-16, U2-12-16 (У1, У2)", "single-lug and double-lug socket eyes"],
        ["KGP (КГП)", "unit that attaches the string to the crossarm"]
      ),
      h2(ORDER),
      list(
        "Insulator type and number per string.",
        "Load class: 7 stands for 70 kN, 12 for 120 kN.",
        "Type of support and conductor, or the project specification."
      ),
    ],
    faq: [
      {
        q: "Can I order a complete set for a string?",
        a: "Yes. Send the insulator type, the type of string and the conductor type. We will prepare a parts list, which must be checked against the project.",
      },
      {
        q: "Why can't class 7 and class 12 parts be mixed?",
        a: "A string is only as strong as its weakest part, and the coupling dimensions differ between classes.",
      },
    ],
    cta: cta("insulator string fittings", "Types", "Insulator type"),
  },
  {
    path: "/produkciya/prohodnye-opornye-izolyatory",
    name: "Bushings and post insulators",
    title: "IPU-10 bushings, IO-10 post and SM busbar insulators, prices",
    description:
      "IPU-10 and TG bushings, IO-10 and OFR post insulators, SM busbar insulators: currents, dimensions and catalog prices. We match them to your cubicle.",
    h1: "Bushings, post insulators and busbar insulators",
    intro:
      "Bushings carry a live conductor through a building wall or a cubicle partition. Post and busbar insulators hold busbars and separate them from the earthed enclosure.",
    content: [
      h2(READ),
      table(
        ["Designation", "Meaning"],
        ["IPU-10/630-7.5 (ИПУ)", "reinforced bushing, 10 kV, 630 A, minimum breaking load 7.5 kN"],
        ["IO-10-3.75 (ИО)", "post insulator, 10 kV, minimum breaking load 3.75 kN"],
        ["SM-76", "busbar insulator up to 1 kV; the number usually equals the height in mm"],
        ["TG", "bushings for 12 and 24 kV cubicles; the dimensions are in the item name"]
      ),
      h2(ORDER),
      list(
        "Voltage and current and, for a bushing, the thickness of the wall or partition.",
        "Mechanical load in kN and connection dimensions.",
        "Material: porcelain or polymer, for indoor or outdoor use.",
        "For busbar insulators, the height and thread."
      ),
    ],
    faq: [
      {
        q: "How do I find a replacement for an old bushing?",
        a: "Send a photo of the marking and the dimensions: length, flange diameter and distance between holes. We will use them to check suitable items.",
      },
      {
        q: "What is the difference between SM and IO?",
        a: "SM are low-voltage insulators for busbars in panels up to 1 kV. IO are designed for medium-voltage switchgear.",
      },
    ],
    cta: cta("bushings or post insulators", "Type", "Voltage and current"),
  },
  {
    path: "/produkciya/kabelnye-mufty",
    name: "Cable joints and terminations",
    title: "Cable joints and terminations 1–10 kV — prices, Kazakhstan",
    description:
      "3PST, 3KVTp, 3KNTp and PKNTp cable joints and terminations for 1 and 10 kV: cross-section ranges and catalog prices. We match them to your cable type.",
    h1: "Cable joints and terminations",
    intro:
      "A joint connects two lengths of cable, and a termination connects a cable to equipment. The choice depends on the cable insulation, voltage, number of cores and cross-section.",
    content: [
      h2(READ),
      table(
        ["Designation", "Meaning"],
        ["3PST-10-70/120 (3ПСТ)", "joint, three cores, plastic insulation, 10 kV, 70–120 mm²"],
        ["3KVTp-10 (3КВТп)", "indoor heat-shrink termination, 10 kV"],
        ["3KNTp-10 (3КНТп)", "outdoor heat-shrink termination, 10 kV"],
        ["(B) (Б)", "bolted lugs or connectors are included in the kit"]
      ),
      h2(ORDER),
      list(
        "Full cable type, number of cores and cross-section.",
        "Voltage and insulation: paper, PVC or cross-linked polyethylene (XLPE).",
        "Where it will be installed: in the ground, indoors or outdoors.",
        "Quantity and whether you need installation."
      ),
    ],
    faq: [
      {
        q: "Does one joint fit several cross-sections?",
        a: "Yes, within the range in its name. For example, 70/120 fits cores of 70, 95 and 120 mm².",
      },
      {
        q: "Can a joint for paper insulation be used on XLPE cable?",
        a: "No. Separate kits are made for each type of insulation and must not be swapped without the manufacturer's permission.",
      },
    ],
    cta: cta("cable joints or terminations", "Cable type", "Voltage", "Place of installation"),
  },
  {
    path: "/produkciya/nakonechniki-kabelnye",
    name: "Cable lugs and sleeves",
    title: "Cable lugs TML, TA, NShVI ferrules and sleeves — Shymkent",
    description:
      "TML, TA, TAM cable lugs, NShVI ferrules, ring and fork terminals, joint sleeves: cross-sections, bolt holes and catalog prices. Quotes by list.",
    h1: "Cable lugs and joint sleeves",
    intro:
      "Lugs and sleeves give a reliable connection of cores to equipment and to each other. They are chosen by core material, cross-section and the diameter of the contact bolt.",
    content: [
      h2(READ),
      table(
        ["Designation", "Meaning"],
        ["TML 16-8 (ТМЛ)", "tinned copper lug, 16 mm² core, M8 bolt"],
        ["TA 95 (ТА)", "aluminium lug, 95 mm² core"],
        ["TAM (ТАМ)", "bimetallic lug: aluminium core side, copper contact side"],
        ["NShVI (НШВИ)", "insulated ferrule for stranded cores"],
        [
          "Sleeve (гильза)",
          "joins two cores by crimping; its material must match the core material",
        ]
      ),
      note(
        "Crimp with a die made for the exact cross-section. Never put an aluminium core into a copper lug: the contact will oxidise and overheat."
      ),
    ],
    faq: [
      {
        q: "Can I send a list of lugs as one file?",
        a: "Yes, attach a spreadsheet to the request or use the quick order by SKU. We will quote everything in one offer.",
      },
      {
        q: "Which lug fits an aluminium cable and a copper busbar?",
        a: "A bimetallic TAM lug: the aluminium part is crimped onto the core and the copper part sits against the busbar.",
      },
    ],
    cta: cta("cable lugs or sleeves", "Types", "Core cross-section"),
  },
  {
    path: "/produkciya/termousadochnaya-trubka",
    name: "Heat-shrink tubing",
    title: "Heat-shrink tubing: sizes and colours — prices, Shymkent",
    description:
      "Heat-shrink tubing in different diameters and colours: sizes before and after shrinking, catalog prices and availability. Delivery across Kazakhstan.",
    h1: "Heat-shrink tubing",
    intro:
      "Heat-shrink tubing insulates and marks wire connections. When heated it shrinks and fits tightly around the core, lug or sleeve.",
    content: [
      h2("How to choose the diameter"),
      list(
        "Size 40/20 means 40 mm before shrinking and 20 mm after full shrinking.",
        "The diameter before shrinking must be larger than the widest part the tubing has to pass over.",
        "The diameter after shrinking must be smaller than the part being insulated, otherwise the tubing will not grip it.",
        "Colour is used to mark phases. The letter at the end of the item name usually stands for the colour."
      ),
    ],
    faq: [
      {
        q: "Is the tubing sold by the metre or by the pack?",
        a: "The sales unit is shown next to the price on the product page.",
      },
      {
        q: "What should I use to shrink the tubing?",
        a: "A heat gun: its even flow does not damage the insulation. Take the temperature from the tubing's documentation.",
      },
    ],
    cta: cta("heat-shrink tubing", "Diameter", "Colour"),
  },
  {
    path: "/produkciya/provod-pv-pugv",
    name: "PV and PuGV wire",
    title: "PV1, PV3, PuGV copper wire — price per metre, Shymkent",
    description:
      "PV1, PV3 and PuGV copper wire and APV aluminium wire: cross-sections, colours and prices per metre in the catalog. For panels and fixed wiring.",
    h1: "PV1, PV3 and PuGV installation wire",
    intro:
      "Single-core PVC-insulated wire is used for panel wiring, earthing and laying in conduits and trunking. Flexible types are easier to use in panels, rigid ones in fixed wiring.",
    content: [
      h2("How the types differ"),
      table(
        ["Type", "Core", "Where it suits"],
        ["PV1 / PuV (ПВ1, ПуВ)", "copper, rigid", "wiring in conduits and trunking"],
        ["PV3 / PuGV (ПВ3, ПуГВ)", "copper, flexible", "panel wiring and moving connections"],
        ["APV (АПВ)", "aluminium", "fixed wiring where the project allows aluminium"]
      ),
      note("Before connecting a flexible core under a screw, crimp an NShVI ferrule onto it."),
    ],
    faq: [
      {
        q: "Are PV3 and PuGV the same thing?",
        a: "PuGV is the current designation of flexible installation wire, PV3 is the earlier one. Check the exact match against the standard and flexibility class stated by the manufacturer.",
      },
      {
        q: "Can I choose the wire colour?",
        a: "State the colour and length in the request and we will check availability for each colour.",
      },
    ],
    cta: cta("installation wire", "Type and cross-section", "Colour"),
  },
  {
    path: "/produkciya/shiny-ad31",
    name: "Aluminium and copper busbars",
    title: "AD31 aluminium busbars and copper busbars — Shymkent",
    description:
      "AD31 and AD31T aluminium busbars, rigid and flexible copper busbars: dimensions, lengths and catalog prices, delivery across Kazakhstan.",
    h1: "AD31 aluminium busbars and copper busbars",
    intro:
      "Busbars distribute current inside panels, cubicles and substations. The catalog has AD31 aluminium busbars, copper busbars and neutral bars in different sizes.",
    content: [
      h2(READ),
      list(
        "AD31T 5x50x4000 (АД31Т): AD31 aluminium alloy, quenched and naturally aged; 5 mm thick, 50 mm wide, 4000 mm long.",
        "The cross-section follows from the dimensions: 5 × 50 = 250 mm².",
        "The permissible current depends on the cross-section, the arrangement of the bars and the temperature. Take it from the project or the tables in the electrical installation code (PUE).",
        "Joining copper to aluminium needs transition plates or special treatment of the contact."
      ),
    ],
    faq: [
      {
        q: "Do you sell busbars cut to size?",
        a: "Product pages show the standard sizes. If you need cutting, list the lengths in the request and we will confirm whether it is possible and the cost.",
      },
      {
        q: "Copper or aluminium: which should I choose?",
        a: "A copper busbar carries more current for the same cross-section, an aluminium one is lighter and cheaper.",
      },
    ],
    cta: cta("busbars", "Material", "Dimensions, mm"),
  },
  {
    path: "/produkciya/izolyatory-podvesnye",
    name: "PS and PSD suspension insulators",
    title: "PS-70, PSD-70, PS-120 suspension insulators, Kazakhstan",
    description:
      "PS-70E, PSD-70E and PS-120B glass suspension insulators and LK 70/35 polymer insulators: catalog prices and designations. Shymkent, delivery in Kazakhstan.",
    h1: "PS, PSD and LK suspension insulators",
    intro:
      "A suspension insulator holds the conductor of an overhead line. Glass discs are assembled into a string, while one LK polymer insulator replaces a whole string.",
    content: [
      h2(READ),
      table(
        ["Designation", "Meaning"],
        ["PS-70E (ПС-70Е)", "glass suspension insulator, mechanical load 70 kN"],
        ["PSD-70E (ПСД-70Е)", "the same with a double skirt, for areas with polluted air"],
        ["PS-120B (ПС-120Б)", "glass suspension insulator, 120 kN"],
        ["LK 70/35 (ЛК)", "polymer line insulator, 70 kN, for a 35 kV line"]
      ),
      note(
        "The number in PS and PSD is the load, not the voltage. The number of discs in the string provides the required voltage."
      ),
      h2(ORDER),
      list(
        "Insulator type and total quantity.",
        "Line voltage and the number of insulators per string in the project.",
        "Whether you need ball eyes, socket eyes, links and clamps."
      ),
    ],
    faq: [
      {
        q: "What is the difference between PSD-70E and PS-70E?",
        a: "The load is the same, 70 kN. PSD has two skirts, so the creepage distance is longer. It is used where the air is polluted.",
      },
    ],
    cta: cta("suspension insulators", "Type", "Line voltage"),
  },
  {
    path: "/produkciya/izolyatory-shtyrevye",
    name: "TF, ShF and ShS pin insulators",
    title: "TF-20, ShF-10, ShF-20, ShS-10 pin insulators, Kazakhstan",
    description:
      "TF-20, ShF-10G and ShF-20G porcelain and ShS-10 glass pin insulators: catalog prices and designations explained. Shymkent, delivery across Kazakhstan.",
    h1: "TF, ShF and ShS pin insulators",
    intro:
      "A pin insulator is screwed onto a pin or hook of the pole, and the conductor is tied to it. It is used on lines from 0.4 to 20 kV.",
    content: [
      h2(READ),
      table(
        ["Designation", "Meaning"],
        ["TF-20 (ТФ-20)", "porcelain, for lines up to 1 kV; 20 is the size, not the voltage"],
        ["ShF-10G (ШФ-10Г)", "porcelain pin insulator for 10 kV"],
        ["ShF-20G (ШФ-20Г)", "porcelain pin insulator for 20 kV"],
        ["ShS-10 (ШС-10)", "glass pin insulator for 10 kV"]
      ),
      h2("Pin insulator data"),
      table(
        ["Type", "Load, kN", "Creepage distance, mm", "Weight, approx., kg"],
        ...withDecimalPoint(pinInsulatorRows)
      ),
      note(
        "The load is the minimum breaking load. The data is for reference and may differ slightly between factories. A dash means the value has to be taken from the product data sheet."
      ),
      h2(ORDER),
      list(
        "Full insulator type and quantity.",
        "Line voltage and conductor type.",
        "Whether you need polyethylene caps, ties, pins and hooks."
      ),
    ],
    faq: [
      {
        q: "Is TF-20 suitable for a 10 kV line?",
        a: "No. TF-20 is designed for lines up to 1 kV, and 20 is its size. For 10 kV choose ShF-10, ShF-20 or ShS-10 according to the project.",
      },
    ],
    cta: cta("pin insulators", "Type", "Line voltage"),
  },
  {
    path: "/produkciya/izolyatory-opornye",
    name: "IO, IOR and SM post insulators",
    title: "IO-10, IOR-10, IOS-35 post and SM insulators, Kazakhstan",
    description:
      "IO-10-3.75, IOR-10 and IOS-35 post insulators and SM-25 to SM-76 busbar insulators: catalog prices and designations. Shymkent, delivery in Kazakhstan.",
    h1: "IO, IOR, IOS post insulators and SM busbar insulators",
    intro:
      "A post insulator holds a busbar and separates it from the earthed enclosure. IO, IOR and IOS are used in substations and cubicles, SM in panels up to 1 kV.",
    content: [
      h2(READ),
      table(
        ["Designation", "Meaning"],
        ["IO-10-3.75 (ИО)", "post insulator, 10 kV, minimum breaking load 3.75 kN"],
        ["IOR-10-7.50 (ИОР)", "ribbed post insulator, 10 kV, 7.5 kN"],
        ["IOS-35-500 (ИОС)", "solid-core post insulator, 35 kV; 500 kgf is about 5 kN"],
        [
          "SM-25 to SM-76",
          "busbar insulator up to 1 kV; the number usually equals the height in mm",
        ]
      ),
      h2(ORDER),
      list(
        "Voltage and location: indoors, under a canopy or outdoors.",
        "Breaking load in kN from the project.",
        "Height and fixing dimensions; for SM, the thread as well."
      ),
    ],
    faq: [
      {
        q: "How does a post insulator differ from a bushing?",
        a: "A post insulator only holds the busbar. A bushing carries current through a wall or partition, so its designation also states the current, for example IPU-10/630.",
      },
    ],
    cta: cta("post insulators", "Type", "Voltage"),
  },
  {
    path: "/produkciya/kabel-vvgng",
    name: "VVGng(A) cable",
    title: "VVGng(A) copper power cable — price per metre, Kazakhstan",
    description:
      "VVGng(A) (ВВГнг) copper cable 3×1.5, 3×2.5, 5×4, 5×6, 5×25, 5×50 and other sizes: catalog prices per metre. Shymkent, delivery across Kazakhstan.",
    h1: "VVGng(A) copper power cable",
    intro:
      "VVGng(A) is a power cable with copper cores and PVC insulation. The letters “ng” mean that cables laid in a bundle do not spread flame.",
    content: [
      h2(READ),
      table(
        ["Part", "Meaning"],
        ["VVG (ВВГ)", "copper cores, PVC insulation and sheath, no armour"],
        ["ng(A)", "does not spread flame when laid in bundles, category A"],
        ["5×6", "five cores of 6 mm²"],
        ["ок, мк, мс", "solid round, stranded round or stranded sector-shaped core"],
        ["(N, PE)", "the cable has neutral and protective cores"]
      ),
      h2(ORDER),
      list(
        "Full type, number of cores and cross-section.",
        "Voltage: 0.66 or 1 kV.",
        "Total length and the length of each piece."
      ),
      note(
        "Projects often require VVGng(A)-LS with low smoke emission. It is a different type and cannot be replaced with VVGng(A) without approval."
      ),
    ],
    faq: [
      {
        q: "What is the difference between VVGng(A) and VVG?",
        a: "Both are copper. The VVGng(A) sheath contains additives, so cables laid in a bundle do not spread flame. Plain VVG is not intended for bundled laying.",
      },
    ],
    cta: cta("VVGng(A) cable", "Number of cores and cross-section"),
  },
  {
    path: "/produkciya/provod-as",
    name: "AS bare conductor",
    title: "AS 50/8, 70/11, 95/16, 240/39 bare conductor, Kazakhstan",
    description:
      "AS (АС) steel-reinforced aluminium conductor 50/8, 70/11, 95/16, 185/29 and 240/39 for overhead lines: catalog prices. Shymkent, delivery in Kazakhstan.",
    h1: "AS bare conductor for overhead lines",
    intro:
      "AS is a bare overhead line conductor: aluminium wires carry the current, and a steel core takes the tension between poles.",
    content: [
      h2(READ),
      table(
        ["Part", "Meaning"],
        ["AS (АС)", "aluminium conductor with a steel core"],
        ["first number", "aluminium cross-section, mm²"],
        ["second number", "steel core cross-section, mm²"]
      ),
      p(
        "The conductor is sold by length and by weight, so check the unit next to the price: metre, kilogram or tonne."
      ),
      h2("Mass, resistance and current of AS conductor"),
      table(
        ["Size", "Mass, kg/km", "Resistance, Ω/km", "Current, A"],
        ...withDecimalPoint(asWireRows)
      ),
      note(
        "Mass without grease and resistance are from GOST 839-80, outdoor current is from the PUE rules. Use the manufacturer's data and the project to order."
      ),
      h2(ORDER),
      list(
        "Type with both numbers and the line length or weight.",
        "Number of conductors and the allowance in the project.",
        "Whether you need clamps, insulators and crossarms."
      ),
    ],
    faq: [
      {
        q: "How does AS differ from SIP?",
        a: "AS is bare and is hung on insulators. SIP is insulated and has its own fittings. The line project defines which one to use.",
      },
    ],
    cta: cta("AS conductor", "Type"),
  },
];
