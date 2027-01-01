import { cta, h2, list, note, ORDER, READ, table } from "@/config/en-blocks";
import type { TranslatedPage } from "@/config/translated-page";

/** English versions of config/panel-landings.ts; see en-pages.ts for the rules. */

const updated = "2027-01-01";

export const enPanelPages: TranslatedPage[] = [
  {
    path: "/produkciya/uzo-difavtomaty",
    updated,
    name: "RCDs and RCBOs",
    title: "VD63 RCDs and RCBOs, 16–63 A — prices in Shymkent",
    description:
      "VD63 (ВД63) residual current devices rated 30 and 300 mA and RCBOs: rated current, leakage current, catalog prices. Delivery across Kazakhstan.",
    h1: "Residual current devices and RCBOs",
    intro:
      "An RCD disconnects the line when current leaks to earth through damaged insulation or a person. An RCBO does the same and also protects against overload and short circuit.",
    content: [
      h2(READ),
      table(
        ["Part of the designation", "Meaning"],
        ["ВД63", "residual current switch without overload protection"],
        ["2Р or 4Р", "number of poles: 2 for single-phase, 4 for three-phase supply"],
        ["16А, 25А, 63А", "rated current the device carries continuously"],
        ["30мА or 300мА", "leakage current at which the device trips"]
      ),
      h2("RCD or RCBO"),
      list(
        "An RCD is always paired with a circuit breaker: on its own it does not protect against overload or short circuit.",
        "An RCBO replaces the pair and takes less space in the panel.",
        "30 mA is chosen to protect people: sockets, water heaters, bathrooms.",
        "300 mA is fitted at the supply to lower the risk of fire caused by leakage. It is too high to protect a person."
      ),
      h2(ORDER),
      list(
        "Rated current and number of poles.",
        "Leakage current: 30 or 300 mA.",
        "Type: AC for ordinary loads, A if the equipment contains electronics.",
        "For an RCBO, the trip curve: B, C or D."
      ),
    ],
    faq: [
      {
        q: "Which RCD rating goes with a 16 A breaker?",
        a: "The RCD's rated current must be no lower than that of the breaker on the line. A 16 or 25 A RCD suits a 16 A breaker.",
      },
      {
        q: "Why does an RCD trip for no visible reason?",
        a: "Common causes are damaged insulation, moisture in a socket or appliance, and a neutral-to-earth connection after the RCD. Lines are switched off one by one to find the leaking one. This is work for an electrician.",
      },
    ],
    cta: cta("RCDs or RCBOs", "Rated current, A", "Leakage current, mA", "Number of poles"),
  },
  {
    path: "/produkciya/avtomaty-va47",
    updated,
    name: "VA47 miniature circuit breakers",
    title: "VA47-63, VA47-29 miniature circuit breakers — Kazakhstan",
    description:
      "VA47-63, VA47-29 and VA96-29 miniature circuit breakers and VA47-63DC for direct current: 1 to 4 poles, ratings and catalog prices. Shymkent.",
    h1: "VA47-63 and VA47-29 miniature circuit breakers",
    intro:
      "A miniature circuit breaker is mounted on a DIN rail in a home, floor or workshop panel. It disconnects the line on overload and short circuit. All catalog ratings with prices are listed below.",
    content: [
      h2(READ),
      table(
        ["Part of the designation", "Meaning"],
        ["ВА47-63", "series of miniature circuit breakers"],
        ["DC", "direct-current version: solar plants, batteries"],
        ["1Р, 2Р, 3Р, 4Р", "number of poles"],
        ["16А, 25А", "rated current"],
        ["6кА", "breaking capacity: the short-circuit current it can interrupt"]
      ),
      h2("How to choose the rating"),
      list(
        "The rating must not exceed the continuous current of the cable: the breaker protects the cable first of all.",
        "1P is used on single-phase lines, 3P on three-phase ones; 2P and 4P also disconnect the neutral.",
        "Curve B suits lines without inrush current, C sockets and mixed loads, D motors.",
        "Do not use an AC breaker in a DC circuit: it may fail to extinguish the arc."
      ),
      h2(ORDER),
      list(
        "Series, number of poles and rated current.",
        "Trip curve: B, C or D.",
        "Breaking capacity in kA if the project specifies it.",
        "Quantity for each rating."
      ),
    ],
    faq: [
      {
        q: "Which breaker is needed for a 3×2.5 cable?",
        a: "A 16 A breaker is usual for a 3×2.5 copper cable on a socket line. The exact rating depends on the installation method and length and is set by the project.",
      },
      {
        q: "Can I fit a higher-rated breaker if the old one keeps tripping?",
        a: "No, find the cause first. If the cable is not designed for the higher current, it will overheat before the breaker trips.",
      },
    ],
    cta: cta("miniature circuit breakers", "Series", "Rated current, A", "Number of poles"),
  },
  {
    path: "/produkciya/vozdushnye-avtomaty",
    updated,
    name: "VA1 and AW45 air circuit breakers",
    title: "VA1, AW45 and HGN air circuit breakers — Kazakhstan",
    description:
      "VA1, AW45 and HGN air circuit breakers from 630 to 6300 A, withdrawable and fixed: catalog items and prices. Quotes for main switchboards.",
    h1: "VA1, AW45 and HGN air circuit breakers",
    intro:
      "An air circuit breaker is fitted at the supply of a main switchboard and on the bus coupler, where currents reach thousands of amperes. Its trip unit is adjustable and its contacts can be serviced.",
    content: [
      h2(READ),
      table(
        ["Designation", "Meaning"],
        ["ВА1 2000/1000А", "2000 A frame, breaker rated current 1000 A"],
        ["выкатной", "withdrawable: replaced without disconnecting the busbars"],
        ["стационарный", "fixed: bolted to the busbars"],
        ["AW45-3200", "AW45 series, 3200 A frame"]
      ),
      h2(ORDER),
      list(
        "Rated current and frame size.",
        "Withdrawable or fixed version, number of poles.",
        "Breaking capacity in kA from the short-circuit calculation.",
        "Voltage of the motor drive and of the closing and shunt-trip coils.",
        "Busbar position: vertical or horizontal."
      ),
      note(
        "If you are replacing an old breaker, send a photo of its nameplate and the opening dimensions: cradles of different series are not interchangeable."
      ),
    ],
    faq: [
      {
        q: "How does an air circuit breaker differ from a moulded-case one?",
        a: "It is designed for high currents, its trip unit is set by time and current, and its contacts and arc chutes can be serviced. A moulded case is not opened: when worn, the whole breaker is replaced.",
      },
      {
        q: "What is included with a withdrawable breaker?",
        a: "It depends on the item. Before invoicing we confirm the cradle, motor drive, coils and auxiliary contacts so that the breaker fits your diagram.",
      },
    ],
    cta: cta("air circuit breakers", "Series", "Rated current, A", "Withdrawable or fixed"),
  },
  {
    path: "/produkciya/avr",
    updated,
    name: "Automatic transfer switches",
    title: "Automatic transfer switches (АВР), 63–250 A — Kazakhstan",
    description:
      "Automatic transfer switches rated 63 to 250 A: NXZM, NZ7 and modular series. Catalog items, prices and the data needed to select one. Shymkent.",
    h1: "Automatic transfer switches (АВР)",
    intro:
      "A transfer switch moves the load to a standby supply or generator when the main supply fails, then returns it. The catalog devices with their rated current are listed below.",
    content: [
      h2(READ),
      table(
        ["Designation", "Meaning"],
        ["АВР 160A NZ7 250S", "rated current 160 A, NZ7 series, frame 250"],
        ["АВР 100A NXZM 125S/3B", "rated current 100 A, NXZM series, frame 125"],
        ["модульное, 63А", "modular: DIN-rail device for a small panel"]
      ),
      h2("What to check before ordering"),
      list(
        "What the standby source is: a second mains supply or a generator. A generator needs a start signal.",
        "The load the standby source must carry, not that of the whole site.",
        "How many poles to switch: whether the neutral must be disconnected.",
        "Whether the load should return to the main supply by itself and after what delay."
      ),
      h2(ORDER),
      list(
        "Rated current and number of poles.",
        "Supply scheme: mains–mains or mains–generator.",
        "Whether you need the device alone or a complete transfer panel."
      ),
    ],
    faq: [
      {
        q: "Will the transfer switch start a generator?",
        a: "Yes, if the generator has automatic start and the transfer switch has a start output. A generator with a manual starter is started by hand, and the switch only transfers the load.",
      },
      {
        q: "Is there a break in supply during the transfer?",
        a: "Yes, a short one: the switch first disconnects one supply and then connects the other. Servers and controls that cannot tolerate a break also need a UPS.",
      },
    ],
    cta: cta("an automatic transfer switch", "Rated current, A", "Standby: mains or generator"),
  },
  {
    path: "/produkciya/vyklyuchateli-nagruzki-vna",
    updated,
    name: "VNA load break switches",
    title: "VNA-10/630 load break switch, 10 kV 630 A — Kazakhstan",
    description:
      "VNA-10/630 load break switches for 10 kV, 630 A: with or without PT fuses, left- and right-hand drive. Catalog items, prices and delivery.",
    h1: "VNA-10/630 load break switches",
    intro:
      "A VNA (ВНА) switch makes and breaks the operating current in 6–10 kV switchgear and provides a visible gap. It does not interrupt short-circuit current: fuses do that.",
    content: [
      h2(READ),
      table(
        ["Designation", "Meaning"],
        ["ВНА", "gas-generating load break switch"],
        ["10/630", "10 kV, rated current 630 A"],
        ["Л (левый), правый", "left or right: the side the drive is on"],
        ["с ПТ", "with holders for PT fuses"],
        ["без ПТ", "without fuses"]
      ),
      h2(ORDER),
      list(
        "Voltage and rated current.",
        "Drive side: left or right.",
        "Whether fuses are needed and the fuse-link current.",
        "Number and position of earthing blades.",
        "Drive type and switchgear type."
      ),
    ],
    faq: [
      {
        q: "When is a VNA switch with fuses needed?",
        a: "When it feeds a power transformer: the fuse interrupts a short circuit and the switch the operating current. The fuse-link is chosen by transformer power.",
      },
      {
        q: "Can a disconnector replace a VNA switch?",
        a: "Not if it has to switch under load. A disconnector is operated only without current because it has no arc-extinguishing device.",
      },
    ],
    cta: cta("VNA load break switches", "Drive side", "With or without fuses"),
  },
  {
    path: "/produkciya/vyklyuchateli-nagruzki-vn32",
    updated,
    name: "VN32 modular switches",
    title: "VN32 modular load break switches — prices, Shymkent",
    description:
      "VN32 (ВН32) DIN-rail load break switches, also called mini isolators: 1 to 4 poles, 25–80 A. Catalog items and prices, delivery across Kazakhstan.",
    h1: "VN32 modular load break switches",
    intro:
      "VN32 is a small isolator on a DIN rail. It switches off a whole panel or one group by hand for maintenance. It has no overload protection, so a circuit breaker is always fitted with it.",
    content: [
      h2("How to choose"),
      list(
        "Rated current no lower than that of the panel's incoming breaker.",
        "2P for a single-phase supply, 3P or 4P for a three-phase one. 4P also disconnects the neutral.",
        "A version with a visible gap lets you see that the contacts are open."
      ),
      h2(ORDER),
      list("Number of poles.", "Rated current.", "Whether a visible gap is needed.", "Quantity."),
    ],
    faq: [
      {
        q: "How does a load break switch differ from a circuit breaker?",
        a: "A breaker disconnects the line by itself on overload and short circuit. VN32 only switches it on and off by hand.",
      },
      {
        q: "Can a circuit breaker be used instead of VN32?",
        a: "It can, but a breaker is not designed for frequent manual switching. That is what a load break switch is for.",
      },
    ],
    cta: cta("VN32 switches", "Rated current, A", "Number of poles"),
  },
  {
    path: "/produkciya/kulachkovye-pereklyuchateli",
    updated,
    name: "LW26 cam switches",
    title: "LW26-20 cam switches — diagrams, prices, Shymkent",
    description:
      "LW26-20, LW112-16 and LW8 cam switches: catalog prices, how to read the designation and which contact diagram to state in an order. Kazakhstan.",
    h1: "LW26, LW112 and LW8 cam switches",
    intro:
      "A cam switch is mounted on a panel door to select a mode, change over supplies or switch a voltmeter between phases. The devices look alike; the contact diagram is what differs.",
    content: [
      h2(READ),
      table(
        ["Part of the designation", "Meaning"],
        ["LW26, LW112, LW8", "switch series"],
        ["20, 16", "rated current in amperes"],
        ["0101, 2037, 4108", "diagram code: handle positions and the contacts closed in each"]
      ),
      note(
        "Diagram codes can differ between manufacturers. When replacing a switch, compare not only the code but also the contact table on the old switch's label."
      ),
      h2(ORDER),
      list(
        "Series, current and the full diagram code.",
        "If there is no code: the number of positions, the handle markings and the number of contacts.",
        "Its purpose: mode selection, reversing, voltmeter, supply changeover."
      ),
    ],
    faq: [
      {
        q: "How do I find a replacement if the code has worn off?",
        a: "Send photos of the handle, the label and the contacts from the side, and say what the device switches. We will match a similar diagram by the number of sections and positions.",
      },
      {
        q: "Can a cam switch start a motor?",
        a: "A small one, if the switch's rated current for motor loads is no lower than the motor current. Larger motors are switched by a contactor.",
      },
    ],
    cta: cta("LW26 cam switches", "Series and diagram code", "Purpose"),
  },
  {
    path: "/produkciya/ampermetry-voltmetry",
    updated,
    name: "Panel ammeters and voltmeters",
    title: "EP-75 and AM-75 panel ammeters and voltmeters — Shymkent",
    description:
      "EP-75 and AM 75-A panel ammeters for current transformers, voltmeters and kilovoltmeters: measuring ranges and catalog prices. Kazakhstan.",
    h1: "Panel ammeters and voltmeters",
    intro:
      "Analogue meters on panel and switchgear doors show current and voltage. The key point when ordering is the range: it must match the current or voltage transformer.",
    content: [
      h2(READ),
      table(
        ["Designation", "Meaning"],
        ["100/5, 400/5", "connected through a 100/5 or 400/5 current transformer"],
        ["400А without a ratio", "scale limit without a ratio; confirm how it is connected"],
        ["75х75", "front panel size in millimetres"],
        ["300В, 500В", "voltmeter for networks up to 1 kV"],
        ["7,5кВ, 12,5кВ", "kilovoltmeter, connected through a voltage transformer"]
      ),
      h2("How to choose"),
      list(
        "The ratio on the ammeter must be the same as on the current transformer, otherwise the reading is wrong.",
        "Choose the range so that the operating current falls in the upper half of the scale.",
        "Check the door cut-out in advance: the front size and the cut-out size are not the same."
      ),
      h2(ORDER),
      list(
        "What you measure: current or voltage.",
        "Range or transformer ratio.",
        "Front size and quantity."
      ),
    ],
    faq: [
      {
        q: "Can a 100/5 ammeter be connected without a current transformer?",
        a: "No. It is designed for 5 A in the secondary circuit, and its scale is already converted to 100 A. Connected directly to the line, it will burn out.",
      },
      {
        q: "How many ammeters does a three-phase supply need?",
        a: "Usually three, one per phase. Often a single voltmeter is fitted and switched between phases by a cam switch.",
      },
    ],
    cta: cta("panel meters", "Ammeter or voltmeter", "Range or ratio", "Front size"),
  },
  {
    path: "/produkciya/bolty-gayki-shayby-din",
    updated,
    name: "DIN bolts, nuts and washers",
    title: "DIN 933 bolts, DIN 934 nuts, DIN 125 washers — Shymkent",
    description:
      "Metric fasteners for busbars, panels and steelwork: DIN 933 bolts, DIN 934 nuts, DIN 125, 127 and 9021 washers, DIN 975 rods. Catalog prices.",
    h1: "DIN 933 and DIN 931 bolts, DIN 934 nuts, DIN 125 washers",
    intro:
      "Fasteners for joining busbars, assembling panels and erecting steelwork. Catalog sizes are given by metric thread: M6, M8, M10 and larger.",
    content: [
      h2("What each standard means"),
      table(
        ["Standard", "Product"],
        ["DIN 933", "hexagon head bolt, threaded over its full length"],
        ["DIN 931", "hexagon head bolt, partly threaded"],
        ["DIN 934", "hexagon nut"],
        ["DIN 125", "flat washer"],
        ["DIN 127", "spring lock washer"],
        ["DIN 9021", "flat washer with a larger outer diameter"],
        ["DIN 975", "threaded rod"]
      ),
      h2("How to read the size"),
      list(
        "М10х100: thread diameter 10 mm, shank length 100 mm. The head height is not included in the length.",
        "“кл 5,8” is the strength class. The higher the numbers, the greater the load the bolt holds.",
        "“оц.” or Galvanized means zinc-coated."
      ),
      h2(ORDER),
      list(
        "Standard, diameter and length.",
        "Strength class and coating.",
        "Quantity in pieces.",
        "Whether you need a set: bolt, nut, flat and spring washer."
      ),
    ],
    faq: [
      {
        q: "How does DIN 933 differ from DIN 931?",
        a: "DIN 933 is threaded up to the head, while DIN 931 has a plain section under it. The second is used when the bolt works in shear inside a hole.",
      },
      {
        q: "Which washers does a bolted busbar joint need?",
        a: "Usually a flat washer to spread the pressure and a spring washer to keep the joint from loosening. Larger washers are often used for aluminium busbars. The project sets the exact set and tightening torque.",
      },
    ],
    cta: cta("fasteners", "Standard", "Diameter and length", "Strength class"),
  },
  {
    path: "/produkciya/khomuty-neylonovye",
    updated,
    name: "Nylon cable ties",
    title: "Nylon cable ties — sizes and prices, Shymkent",
    description:
      "Nylon cable ties from 2.5×100 to 12×360 mm: sizes and catalog prices, how to choose the length for a cable bundle. Delivery across Kazakhstan.",
    h1: "Nylon cable ties",
    intro:
      "Nylon ties bundle wires in a panel and fix cable to a tray, messenger wire or bracket. A tie is single-use: it can only be removed by cutting it.",
    content: [
      h2("How to choose the size"),
      list(
        "4.8×250: strap width 4.8 mm, length 250 mm. The wider the strap, the greater the load it holds.",
        "The length should be at least three and a half bundle diameters. A 50 mm bundle needs a tie of 180 mm or longer.",
        "A width of 2.5–3.6 mm is enough for thin wires in a panel; 7–12 mm is used for power cable on a tray.",
        "Ordinary white nylon becomes brittle in sunlight. For outdoor use ask for UV-resistant ties."
      ),
      h2(ORDER),
      list(
        "Width and length.",
        "Colour and place of use: indoors or outdoors.",
        "Number of packs or pieces."
      ),
    ],
    faq: [
      {
        q: "How many ties are in a pack?",
        a: "The number is in the name: “100 шт” is a pack of 100, “500 шт” a pack of 500. For other items the sales unit is shown on the product card.",
      },
      {
        q: "Can ties hold SIP cable on a pole?",
        a: "Ties only bundle the cores together. The cable itself is held by anchor and suspension clamps: nylon is not designed for the weight of the line.",
      },
    ],
    cta: cta("nylon cable ties", "Width and length", "Indoors or outdoors"),
  },
];
