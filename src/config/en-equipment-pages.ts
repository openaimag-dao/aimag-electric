import { cta, h2, list, note, ORDER, READ, table } from "@/config/en-blocks";
import type { TranslatedPage } from "@/config/translated-page";

/** English product-family pages: transformers, substations, switching and protection devices. */
export const enEquipmentPages: TranslatedPage[] = [
  {
    path: "/produkciya/transformatory-tmg",
    name: "TMG oil transformers",
    title: "TMG oil transformers 25–2500 kVA — prices, Kazakhstan",
    description:
      "TMG (ТМГ) hermetic oil-immersed transformers 6(10)/0.4 kV from 25 to 2500 kVA, vector groups Dyn11 and Yyn0. Prices and quotes across Kazakhstan.",
    h1: "TMG oil-immersed power transformers",
    intro:
      "TMG is a three-phase oil-immersed power transformer in a hermetically sealed tank. It steps 6 or 10 kV down to 0.4 kV in the substations of plants, settlements and construction sites.",
    content: [
      h2("How to read the TMG designation"),
      table(
        ["Example: ТМГ 630/10-0,4 У1, Д/Ун-11", "Meaning"],
        ["TMG (ТМГ)", "three-phase, oil-immersed, hermetically sealed"],
        ["630", "rated power, kVA"],
        ["10-0.4", "high-voltage and low-voltage winding voltages, kV"],
        ["U1 (У1)", "temperate climate, outdoor installation"],
        ["Dyn11 (Д/Ун-11)", "winding connection and vector group"]
      ),
      h2("What we need for a quote"),
      list(
        "Power in kVA and HV/LV voltages.",
        "Winding connection and vector group from the project.",
        "Requirements for instruments and bushings.",
        "Place of installation, delivery city and unloading conditions: the equipment is heavy."
      ),
    ],
    faq: [
      {
        q: "TMG or dry-type TSL: which should I choose?",
        a: "Oil-filled TMG units are mostly installed outdoors and in separate substations. Dry-type TSL units are chosen for indoor installation where fire safety rules make oil undesirable. The designer decides.",
      },
      {
        q: "Which vector group do I need: Dyn11 or Yyn0?",
        a: "The project defines it. Dyn11 copes better with unbalanced loads. For parallel operation with an existing transformer the vector groups must match.",
      },
      {
        q: "How do I find out the lead time?",
        a: "Availability is shown on each product page. We confirm the lead time for items supplied to order in the quote.",
      },
    ],
    cta: cta("TMG transformer", "Power, kVA", "Voltage, kV", "Vector group"),
  },
  {
    path: "/produkciya/suhie-transformatory-tsl",
    name: "TSL dry-type transformers",
    title: "TSL dry-type transformers 6(10)/0.4 kV — prices, Shymkent",
    description:
      "TSL (ТСЛ) cast-resin dry-type transformers for 6(10)/0.4 kV: ratings, vector groups and catalog prices. Request a quote with delivery in Kazakhstan.",
    h1: "TSL dry-type power transformers",
    intro:
      "TSL is a three-phase dry-type transformer with cast winding insulation. It contains no oil, so it is installed inside buildings: shopping centres, hospitals, workshops and built-in substations.",
    content: [
      h2("How to read the TSL designation"),
      table(
        ["Example: ТСЛ-1000/6(10)-0,4 У3, Д/Ун-11", "Meaning"],
        ["TSL (ТСЛ)", "three-phase, dry-type, with cast insulation"],
        ["1000", "rated power, kVA"],
        ["6(10)-0.4", "winding voltages, kV"],
        ["U3 (У3)", "temperate climate, indoor installation"],
        ["Dyn11 (Д/Ун-11)", "winding connection and vector group"]
      ),
      h2(ORDER),
      list(
        "Power, voltages and vector group.",
        "Whether you need a protective enclosure, and its IP rating.",
        "Requirements for temperature monitoring and cooling fans.",
        "Dimensions of the room and of the openings the equipment will be brought through."
      ),
    ],
    faq: [
      {
        q: "Can a TSL transformer be installed outdoors?",
        a: "Version U3 is designed for indoor use. For outdoor installation, consider an oil-filled TMG or a dry-type transformer inside a substation housing, as the project requires.",
      },
      {
        q: "Does a dry-type transformer need an enclosure?",
        a: "It depends on who has access and on the conditions in the room. State the IP rating you need and we will quote the set.",
      },
    ],
    cta: cta("TSL transformer", "Power, kVA", "Voltage, kV", "Enclosure"),
  },
  {
    path: "/produkciya/transformatornye-podstancii-ktp",
    name: "KTP packaged substations",
    title: "KTP packaged transformer substations 25–2500 kVA, Kazakhstan",
    description:
      "KTP, KTPN, KTPP and modular 2KTPB packaged substations 6(10)/0.4 kV: how they differ and what to send for a quote. Delivery across Kazakhstan.",
    h1: "KTP packaged transformer substations",
    intro:
      "A KTP (КТП) takes 6 or 10 kV and supplies 0.4 kV to a settlement, workshop or construction site. Inside are an incoming unit, a power transformer and a distribution board.",
    content: [
      h2("Types"),
      table(
        ["Designation", "Meaning"],
        ["KTPN (КТПН)", "for outdoor installation, usually a kiosk"],
        ["KTPP (КТПП)", "for industrial plants"],
        ["KTPND (КТПНД)", "for oil production"],
        ["2KTPB (2КТПБ)", "modular, with two transformers"],
        ["number in kVA", "transformer power"]
      ),
      h2(ORDER),
      list(
        "A completed questionnaire or a single-line diagram.",
        "Power and number of transformers, and whether they should be included.",
        "Voltage, 6 or 10 kV; overhead or cable entry and exit.",
        "Number and ratings of outgoing lines, and whether you need metering.",
        "Place of installation and delivery city."
      ),
    ],
    faq: [
      {
        q: "How much does a KTP cost?",
        a: "The price depends on the power, the diagram, the number of outgoing lines and whether a transformer is included. Send the questionnaire and we will prepare a quote.",
      },
      {
        q: "What power should the substation have?",
        a: "The load calculation in the project and the technical conditions of the power company define it. If you have no project, send a list of loads with their power.",
      },
    ],
    cta: cta("KTP substation", "Power, kVA", "Voltage, 6 or 10 kV", "Number of outgoing lines"),
  },
  {
    path: "/produkciya/transformatory-toka-t-066",
    name: "T-0.66 current transformers",
    title: "T-0.66 current transformers 50/5–5000/5 A — Shymkent",
    description:
      "T-0.66 and TShP-0.66 current transformers for networks up to 0.66 kV: ratios from 50/5 to 5000/5 A, catalog prices, selection for your meter and load.",
    h1: "T-0.66 current transformers",
    intro:
      "T-0.66 (Т-0,66) are measuring current transformers for networks up to 660 V. They are installed in metering and distribution panels when the load current is too high for direct connection of the meter.",
    content: [
      h2("How to choose a T-0.66"),
      list(
        "Choose the ratio (150/5, 400/5 and so on) by the operating current of the supply.",
        "Take the accuracy class for metering from the technical conditions: usually 0.5 or 0.5S.",
        "The rated burden in VA must match the meter and the length of the measuring circuits.",
        "TShP (ТШП) is the window type: the busbar passing through the window serves as the primary winding. Check the window size against your busbar."
      ),
      note(
        "Never open the secondary winding of a current transformer under load: a dangerous voltage appears at its terminals."
      ),
    ],
    faq: [
      {
        q: "When is a meter connected through current transformers?",
        a: "When the load current is above the maximum current of a direct-connection meter. Agree the wiring diagram and accuracy class with the power company.",
      },
      {
        q: "How many current transformers does a three-phase supply need?",
        a: "Usually three, one per phase. The metering diagram in the project defines the exact number.",
      },
    ],
    cta: cta("T-0.66 current transformers", "Ratio", "Accuracy class"),
  },
  {
    path: "/produkciya/transformatory-toka-tol",
    name: "TOL current transformers",
    title: "TOL-10 and TOL-20 current transformers — prices, Kazakhstan",
    description:
      "TOL-10 and TOL-20 (ТОЛ) cast-insulated post-type current transformers: ratios, accuracy classes 0.5 and 10P, catalog prices, delivery in Kazakhstan.",
    h1: "TOL-10 and TOL-20 current transformers",
    intro:
      "TOL is a post-type current transformer with cast insulation for metal-enclosed switchgear. It feeds metering and measuring instruments and relay protection. Catalog items with ratios and prices are listed below.",
    content: [
      h2("How to read the TOL designation"),
      table(
        ["Part of the designation", "Meaning"],
        ["TOL (ТОЛ)", "post-type current transformer with cast insulation"],
        ["10 or 20", "voltage class, kV"],
        ["0.5 / 0.5S", "accuracy class of the winding for measuring and metering"],
        ["10P (10Р)", "accuracy class of the winding for relay protection"],
        ["10/15 VA", "rated secondary burdens of the windings"],
        ["300/5", "rated primary and secondary current, A"]
      ),
      h2(ORDER),
      list(
        "Voltage class and ratio, for example TOL-10, 300/5.",
        "Number of secondary windings, their accuracy classes and burdens in VA.",
        "Requirements for thermal and dynamic withstand current from the project.",
        "Climatic version, quantity and delivery city."
      ),
      note(
        "For commercial metering, agree the accuracy class and calibration interval with the power company in advance."
      ),
    ],
    faq: [
      {
        q: "What is the difference between the 0.5 and 10P windings?",
        a: "The class 0.5 winding is accurate at operating currents and is used for measuring and metering. The 10P winding keeps its rated error at high multiples of the current and is used for relay protection.",
      },
      {
        q: "How do I choose the ratio?",
        a: "The primary current follows the maximum operating current of the feeder in the project, the secondary current follows the input of the instruments and protection, most often 5 A. A primary current that is too high reduces metering accuracy at low load.",
      },
      {
        q: "Can I order a version that is not in the list?",
        a: "Send the full designation or a questionnaire. We will check whether we can supply it and prepare a quote.",
      },
    ],
    cta: cta("TOL current transformers", "Type", "Ratio", "Accuracy class"),
  },
  {
    path: "/produkciya/transformatory-toka-tpol-tzlm",
    name: "TPOL, TPL, TZLM current transformers",
    title: "TPOL-10, TPL, TLO, TZLM current transformers — Shymkent",
    description:
      "TPOL-10, TPL, TLK-10 and TLO-10 current transformers and TZLM zero-sequence transformers: how they differ and what to include in a request.",
    h1: "TPOL, TPL, TLK, TLO and TZLM current transformers",
    intro:
      "These transformers are installed in 6–10 kV switchgear. They reduce the current to a level that meters and relay protection can work with.",
    content: [
      h2("How the types differ"),
      table(
        ["Type", "Purpose"],
        [
          "TPOL, TPL (ТПОЛ, ТПЛ)",
          "bushing type with cast insulation, mounted in the opening between compartments",
        ],
        ["TLK, TLO (ТЛК, ТЛО)", "post type with cast insulation for switchgear cubicles"],
        ["TZLM (ТЗЛМ)", "zero-sequence type, fitted around a cable for earth-fault protection"]
      ),
      h2(ORDER),
      list(
        "Type and ratio, for example 150/5.",
        "Accuracy class of each winding: 0.5S or 0.5 for metering, 10P for protection.",
        "For TZLM, the outer diameter of the cable.",
        "Cubicle type, or dimensions for a replacement."
      ),
    ],
    faq: [
      {
        q: "Can a TPL be replaced with a TPOL?",
        a: "First compare the ratio, accuracy class, winding burden and mounting dimensions. The types differ in design, so agree the replacement with the project.",
      },
      {
        q: "What is a TZLM for?",
        a: "It responds to zero-sequence current and signals the protection when an earth fault occurs on a cable line.",
      },
    ],
    cta: cta("current transformers", "Type", "Ratio", "Accuracy class"),
  },
  {
    path: "/produkciya/transformatory-napryazheniya",
    name: "Voltage transformers",
    title: "Voltage transformers NTMI, ZNOL, NOM, JDZ — Kazakhstan",
    description:
      "NTMI, NOM, ZNOL, NOLP and JDZ voltage transformers for 6, 10 and 35 kV metering and relay protection. Catalog items and designations explained.",
    h1: "Voltage transformers for 6, 10 and 35 kV",
    intro:
      "A voltage transformer steps high voltage down to 100 V for meters, instruments and relay protection. The catalog has single-phase and three-phase versions for 6, 10 and 35 kV.",
    content: [
      h2("How the versions differ"),
      table(
        ["Designation", "Meaning"],
        ["NOM (НОМ)", "single-phase, oil-immersed"],
        [
          "NTMI (НТМИ)",
          "three-phase, oil-immersed, with a winding for monitoring network insulation",
        ],
        ["ZNOL (ЗНОЛ)", "single-phase with an earthed terminal, cast insulation"],
        ["NOLP (НОЛП)", "single-phase, cast insulation, with a built-in fuse"],
        ["JDZ, JDZX", "cast-insulated series; the type and voltage are in the marking"]
      ),
      h2(ORDER),
      list(
        "Rated network voltage and connection diagram.",
        "Accuracy class and winding power in VA.",
        "Indoor or outdoor installation.",
        "Whether you need an additional winding for insulation monitoring."
      ),
    ],
    faq: [
      {
        q: "Why does a ZNOL have an earthed terminal?",
        a: "Three such transformers are connected as a group between the phases and earth. This makes it possible to measure phase voltages and monitor the network insulation.",
      },
      {
        q: "Can an NTMI be replaced with a ZNOL group?",
        a: "This replacement is used, but it must be agreed with the project: check the diagram, winding power, accuracy class and protection against ferroresonance.",
      },
    ],
    cta: cta("voltage transformers", "Type", "Voltage, kV", "Accuracy class"),
  },
  {
    path: "/produkciya/vakuumnye-vyklyuchateli",
    name: "VV/AE vacuum circuit breakers",
    title: "VV/AE vacuum circuit breakers 10 and 24 kV — Kazakhstan",
    description:
      "VV/AE (ВВ/АЕ) fixed-type vacuum circuit breakers: rated currents 630–4000 A, breaking capacity 25 and 31.5 kA. Catalog items and quotes.",
    h1: "VV/AE vacuum circuit breakers",
    intro:
      "A vacuum circuit breaker switches medium-voltage feeders on and off, including under short circuit. The arc is extinguished in a vacuum chamber.",
    content: [
      h2(READ),
      table(
        ["Part of the designation", "Meaning"],
        ["12 or 24", "highest operating voltage, kV"],
        ["630, 1250, 1600, 4000 A", "rated current"],
        ["25 or 31.5 kA", "rated breaking current"],
        ["150, 210, 275 mm", "distance between poles"]
      ),
      h2(ORDER),
      list(
        "Network voltage, rated current and breaking current from the project.",
        "Fixed or withdrawable version, pole spacing.",
        "Voltage of the control circuits and the drive.",
        "Cubicle type if the breaker is a replacement."
      ),
    ],
    faq: [
      {
        q: "Does a 12 kV breaker suit a 10 kV network?",
        a: "Yes, 12 kV is the highest operating voltage of devices for 10 kV networks. Compare the breaking current with the calculated short-circuit current.",
      },
      {
        q: "What do you need to replace an oil circuit breaker?",
        a: "The cubicle type, photos and dimensions of the old device, the rated current and the control voltage. They show whether the new breaker fits and whether adapter parts are needed.",
      },
    ],
    cta: cta("vacuum circuit breaker", "Rated current, A", "Breaking current, kA", "Pole spacing"),
  },
  {
    path: "/produkciya/razediniteli-vysokovoltnye",
    name: "RVZ, RLND, RDZ disconnectors",
    title: "RVZ, RLND, RDZ disconnectors 10–35 kV — prices, Kazakhstan",
    description:
      "RVZ and RVFZ indoor disconnectors, RLND and RDZ outdoor disconnectors: currents 400–1000 A, drives and catalog prices. Quotes across Kazakhstan.",
    h1: "RVZ, RLND and RDZ high-voltage disconnectors",
    intro:
      "A disconnector makes a visible break in the circuit for safe work on a line or in a cubicle. It must not be used to break load current: that is the job of a circuit breaker. The catalog has versions for indoor switchgear and overhead lines.",
    content: [
      h2("How the series differ"),
      table(
        ["Series", "Installation", "Feature"],
        ["RVZ (РВЗ)", "indoor", "with earthing blades"],
        ["RVFZ (РВФЗ)", "indoor", "shaped version with bushings, earthing blades"],
        ["RLND (РЛНД)", "outdoor", "line type, for overhead lines and substation entries"],
        ["RDZ (РДЗ)", "outdoor", "two-column, with earthing blades"]
      ),
      h2(ORDER),
      list(
        "Voltage and rated current, for example 10 kV, 630 A.",
        "Number and position of the earthing blades.",
        "Type of drive and length of the rods.",
        "Climatic version and insulator material."
      ),
    ],
    faq: [
      {
        q: "Is the drive included with the disconnector?",
        a: "It depends on the item: if the drive is included, the item name says so. If not, add the drive type you need to the request.",
      },
      {
        q: "What is the difference between a disconnector and a load-break switch?",
        a: "A load-break switch breaks operating currents and has an arc-extinguishing device. A disconnector is operated only without load and provides a visible break.",
      },
    ],
    cta: cta("disconnector", "Type", "Voltage and current", "Drive"),
  },
  {
    path: "/produkciya/rubilniki-vr32",
    name: "VR32 and RE19 knife switches",
    title: "VR32, RE19, RPS switch-disconnectors 100–1600 A — Shymkent",
    description:
      "VR32, RE19 and RPS knife switches and switch-disconnectors: currents from 100 A, with or without arc chutes, catalog prices and availability.",
    h1: "VR32, RE19 and RPS knife switches",
    intro:
      "Knife switches and switch-disconnectors isolate a section of a network up to 1 kV and make a visible break. They are installed at panel inputs, at distribution points and for supply changeover.",
    content: [
      h2("What to look at"),
      list(
        "The rated current is given in the item name.",
        "Single-throw switches disconnect, double-throw switches change over between supplies.",
        "A version with arc chutes is needed to switch under load. Without them the device is operated with no current.",
        "The handle can be on the side, offset at the front or removable. Check the space in the panel.",
        "RPS (РПС) is also fitted with fuse links. State their size in the request."
      ),
      note(
        "The digits after the series, for example 31250 or 30220, encode the number of throws and poles, the type of drive and the arc chutes. Copy the designation from the project in full."
      ),
    ],
    faq: [
      {
        q: "Can a knife switch break a load?",
        a: "Only if the version is designed for it: it has arc chutes and a stated utilisation category. Devices without arc chutes are operated with the load removed.",
      },
      {
        q: "Which switch do I need for mains and generator supplies?",
        a: "A double-throw changeover switch with a neutral position. Choose the rated current by the larger of the two supplies.",
      },
    ],
    cta: cta("knife switches", "Full designation", "Rated current, A"),
  },
  {
    path: "/produkciya/avtomaty-va98",
    name: "VA98 moulded-case breakers",
    title: "VA98 and VA57 moulded-case circuit breakers — Shymkent",
    description:
      "VA98, VA57 and AM1 moulded-case circuit breakers: rated currents, breaking capacity, catalog prices and availability. Quotes for panels and substations.",
    h1: "VA98 and VA57 moulded-case circuit breakers",
    intro:
      "Moulded-case circuit breakers protect supplies, mains and large loads against overload and short circuit. Catalog items with rated current and price are listed below.",
    content: [
      h2("How to choose a moulded-case breaker"),
      list(
        "Rated current of the trip unit: by the calculated line current and the cable cross-section.",
        "Breaking capacity in kA: no lower than the short-circuit current at the point of installation.",
        "The frame size sets the maximum current: in ВА98-100Н 80А the frame is rated up to 100 A and the trip unit for 80 A.",
        "Number of poles and voltage: by the panel diagram.",
        "Shunt trip, motor drive and auxiliary contacts are ordered separately."
      ),
    ],
    faq: [
      {
        q: "How does a moulded-case breaker differ from a miniature one?",
        a: "Miniature breakers are mounted on a DIN rail and usually do not exceed 125 A. Moulded-case breakers are fixed to a mounting plate and are designed for higher currents and short-circuit currents.",
      },
      {
        q: "Can a breaker be replaced with another manufacturer's equivalent?",
        a: "Yes, if the rated current, breaking capacity, number of poles and trip characteristics match. Also check the dimensions and the busbar connection.",
      },
    ],
    cta: cta("moulded-case circuit breakers", "Type", "Rated current, A", "Number of poles"),
  },
  {
    path: "/produkciya/kontaktory-cjx2",
    name: "CJX2 contactors",
    title: "CJX2-0910, CJX2-1210 contactors and starters — Shymkent",
    description:
      "CJX2-0910, CJX2-1210 and other contactors, modular contactors and starters: coil voltage, contacts and catalog prices. Delivery across Kazakhstan.",
    h1: "CJX2 contactors and magnetic starters",
    intro:
      "A contactor switches motors, heating and lighting remotely. To choose one you need the operating current, the coil voltage and the number of auxiliary contacts.",
    content: [
      h2("How to read the CJX2 designation"),
      table(
        ["Designation", "Meaning"],
        ["CJX2-0910", "9 A in category AC-3, one normally open auxiliary contact"],
        ["CJX2-0901", "9 A in category AC-3, one normally closed auxiliary contact"],
        ["CJX2-1210", "12 A in category AC-3, one normally open auxiliary contact"]
      ),
      h2("How to choose"),
      list(
        "For a motor look at the AC-3 current, for heating at the AC-1 current.",
        "The coil voltage must match the control circuit: 24, 110, 220 or 380 V.",
        "To protect a motor, add a thermal relay or a motor protection circuit breaker.",
        "Reversing needs two contactors and a mechanical interlock."
      ),
    ],
    faq: [
      {
        q: "What is the difference between a contactor and a magnetic starter?",
        a: "A starter is a contactor assembled to control a motor, usually with a thermal relay. A contactor on its own gives no overload protection.",
      },
      {
        q: "What is the coil voltage of a contactor?",
        a: "It is given in the item name or specifications. If it is not, state the voltage you need in the request and a manager will check the version.",
      },
    ],
    cta: cta("contactors", "Type", "Operating current, A", "Coil voltage, V"),
  },
  {
    path: "/produkciya/rs83-relejnaya-zaschita",
    name: "RS83 protection relays",
    title: "RS83 microprocessor protection relays — Kazakhstan",
    description:
      "RS83-A, RS83-V, RS83-AV, RS80 and RS40 protection relays and arc-fault detectors for 6–35 kV networks. Version selection and quotes.",
    h1: "RS83 microprocessor protection relays and arc protection",
    intro:
      "RS83 (РС83) is a series of microprocessor protection and automation devices for 6–35 kV feeders. The catalog has current protection, voltage protection, combined versions and arc-protection devices.",
    content: [
      h2("Which version to choose"),
      table(
        ["Version", "Purpose"],
        ["RS83-A (РС83-А)", "current protection and automation"],
        ["RS83-V (РС83-В)", "voltage protection"],
        ["RS83-AV (РС83-АВ)", "current and voltage protection and automation"],
        ["RS83-S (РС83-С)", "central alarm signalling"],
        ["RS80-MAVR (РС80-МАВР)", "automatic transfer to a standby supply"],
        ["RS40-ARK (РС40-АРК)", "optical arc protection"],
        ["Altey (Алтей)", "digital protection and automation devices"]
      ),
      h2(ORDER),
      list(
        "Full order code: the digits after RS83 define the inputs, outputs and communication.",
        "Type of feeder: incomer, outgoing line, transformer or bus section breaker.",
        "Auxiliary supply and secondary current of the current transformers.",
        "Communication protocol required by the upper-level system.",
        "Quantity and delivery city."
      ),
      note(
        "If you have no order code, send the single-line diagram and the list of protection functions from the project. We will select the version and agree it with you before issuing an invoice."
      ),
    ],
    faq: [
      {
        q: "How do I read the long code after RS83?",
        a: "The digits describe the supply, the number of digital inputs and relays, the communication interface and additional functions. The code is checked against the manufacturer's documents for the specific version. Send the full code and we will verify it before quoting.",
      },
      {
        q: "Can electromechanical relays be replaced with an RS83?",
        a: "Yes, when cubicles are upgraded one device replaces several relays. The secondary circuits must be checked and the settings recalculated.",
      },
      {
        q: "Do you have arc-fault detectors?",
        a: "Yes, they are in the catalog. To select one, state the number of compartments, the type of sensors and the length of the optical lines.",
      },
    ],
    cta: cta("RS83 protection relay", "Order code", "Type of feeder"),
  },
  {
    path: "/produkciya/razryadniki-opn",
    name: "RVO and OPN surge arresters",
    title: "RVO-10, RVO-6 and OPN-10 kV surge arresters — prices",
    description:
      "RVO-6, RVO-10 and RVN-0.5 valve arresters and OPN surge arresters for 0.4–35 kV: catalog items, prices and designations explained.",
    h1: "RVO and RVN valve arresters, OPN surge arresters",
    intro:
      "Arresters protect the insulation of transformers, cubicles and lines against lightning and switching overvoltages. They are connected between phase and earth next to the protected equipment.",
    content: [
      h2(READ),
      table(
        ["Designation", "Meaning"],
        ["RVO-10 (РВО-10)", "light-duty valve arrester for 10 kV networks"],
        ["RVN-0.5 (РВН-0,5)", "low-voltage valve arrester, 0.5 kV"],
        ["OPN-10 (ОПН-10)", "non-linear surge arrester for 10 kV networks"],
        [
          "HY5WS-17/50",
          "surge arrester with a 5 kA rated discharge current: 17 kV is the rated voltage of the device, 50 kV the residual voltage",
        ]
      ),
      h2(ORDER),
      list(
        "Network voltage and neutral earthing mode.",
        "What you are protecting: a transformer, cubicle, cable entry or line.",
        "Housing: porcelain or polymer, for indoor or outdoor use.",
        "Quantity. A three-phase feeder usually takes three devices."
      ),
    ],
    faq: [
      {
        q: "Can an RVO be replaced with an OPN?",
        a: "This replacement is common, but the OPN is chosen by the highest operating voltage of the network and the neutral mode, not only by the “10 kV” label. The designer confirms the parameters.",
      },
      {
        q: "Why is a 10 kV arrester marked 17/50?",
        a: "17 kV is the rated voltage of the arrester itself, which is higher than the network voltage. 50 kV is the voltage that remains across it at the discharge current.",
      },
    ],
    cta: cta("surge arresters", "Type", "Network voltage", "Protected equipment"),
  },
  {
    path: "/produkciya/predohraniteli",
    name: "Fuses",
    title: "PPN, PN2 and PT fuses and fuse links — prices, Shymkent",
    description:
      "PPN and PN2 fuses up to 1 kV, PT high-voltage fuses for 10 kV, fuse links and holders: sizes, currents and catalog prices. Delivery in Kazakhstan.",
    h1: "Fuses and fuse links",
    intro:
      "A fuse breaks the circuit in case of a short circuit or overload. The catalog has PPN (ППН) and PN2 (ПН2) low-voltage fuse links and high-voltage fuses that protect 6–10 kV transformers.",
    content: [
      h2("How to choose a replacement"),
      list(
        "Copy the full marking: series, size, rated current and voltage.",
        "For blade-type fuse links the size (00, 1, 2, 3) must match the base.",
        "For high-voltage PT (ПТ) fuses check the cartridge dimensions: the item names give the diameter and length in mm.",
        "Replace a fuse link only with one of the same current and characteristic. A higher rating will not protect the line."
      ),
    ],
    faq: [
      {
        q: "What does ПТ-1,1-10-160А (70*460) mean?",
        a: "It is a PT fuse, version 1.1, for 10 kV and 160 A. The diameter and length of the cartridge in millimetres are in brackets.",
      },
      {
        q: "Can I order holders and bases?",
        a: "Yes, they are in the “Protection and relays” category. State the series and size of the fuse link so that we can match the base.",
      },
    ],
    cta: cta("fuses", "Full marking", "Rated current, A"),
  },
  {
    path: "/produkciya/silovye-transformatory",
    name: "Power transformers",
    title: "Power transformers 25–4000 kVA — prices, Kazakhstan",
    description:
      "Power transformer prices from 25 to 4000 kVA: TMG oil and TSL dry-type 6(10)/0.4 kV units in one table. Shymkent, delivery across Kazakhstan.",
    h1: "Power transformers: prices by rated power",
    intro:
      "A power transformer steps 6 or 10 kV down to 0.4 kV. Oil-filled TMG units cost less and stand outdoors or in a substation, dry-type TSL units are installed inside buildings.",
    content: [
      h2("TMG or TSL: which to choose"),
      table(
        ["Parameter", "TMG (ТМГ)", "TSL (ТСЛ)"],
        ["Cooling", "oil in a sealed tank", "air, cast resin windings"],
        ["Location", "outdoors, separate or packaged substation", "inside buildings"],
        ["Price at the same power", "lower", "higher"],
        ["Power in the catalog", "25–2500 kVA", "63–4000 kVA"]
      ),
      h2("What to include in your request"),
      list(
        "Power in kVA from the project.",
        "Voltages: 6 or 10 kV input, 0.4 kV output.",
        "Vector group: Dyn11, Yyn0 or Yzn11.",
        "Place of installation and delivery city: a crane is needed for unloading."
      ),
    ],
    faq: [
      {
        q: "How much does a power transformer cost?",
        a: "The price depends on the power and type. Catalog prices for TMG and TSL are in the table on this page. Delivery and installation are quoted separately.",
      },
    ],
    cta: cta("power transformer", "Power, kVA", "Voltage, kV", "Type: TMG or TSL"),
  },
  {
    path: "/produkciya/transformatory-toka",
    name: "Current transformers",
    title: "Current transformers 0.66, 10 and 20 kV — prices, Kazakhstan",
    description:
      "T-0.66 current transformers for panels and TOL, TPOL, TLO, TZLM for 10–20 kV: ratios from 20/5 to 5000/5 A, catalog prices, delivery across Kazakhstan.",
    h1: "Current transformers: T-0.66, TOL, TPOL, TZLM",
    intro:
      "A current transformer reduces a large current to 5 A so that a meter, an ammeter or a protection relay can measure it. The type depends on the network voltage and the place of installation.",
    content: [
      h2("Which type for what"),
      table(
        ["Type", "Voltage", "Where it is installed"],
        ["T-0.66, TShP-0.66 (Т-0,66)", "up to 0.66 kV", "metering and distribution panels"],
        ["TOL, TLK, TLO (ТОЛ)", "10–20 kV", "switchgear cubicles"],
        ["TPOL, TPL (ТПОЛ)", "10 kV", "opening between cubicle compartments"],
        ["TZLM (ТЗЛМ)", "cable lines", "on the cable, for earth fault protection"]
      ),
      h2("What to include in your request"),
      list(
        "Ratio, for example 200/5 or 600/5.",
        "Accuracy class: 0.5 or 0.5S for metering, 10P for protection.",
        "Network voltage and quantity."
      ),
    ],
    faq: [
      {
        q: "What does 200/5 mean on a current transformer?",
        a: "When 200 A flows in the line, the instruments receive 5 A. Meter readings are multiplied by the ratio: 200 divided by 5 is 40.",
      },
    ],
    cta: cta("current transformer", "Ratio", "Accuracy class", "Voltage"),
  },
];
