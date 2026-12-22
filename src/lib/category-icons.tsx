import {
  Bolt,
  Boxes,
  Cable,
  Combine,
  Factory,
  Gauge,
  HardHat,
  Lightbulb,
  Link2,
  Package,
  Plug,
  RectangleHorizontal,
  Server,
  Shield,
  ShieldCheck,
  ToggleRight,
  UtilityPole,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

/**
 * Maps the icon *name* stored on Category (a string, DB-safe) to a Lucide
 * component. Keeps icons out of the data layer so category records can cross
 * the server/client boundary and live in Postgres.
 */
const ICONS: Record<string, LucideIcon> = {
  Cable,
  Zap,
  Shield,
  Link2,
  Combine,
  ToggleRight,
  Factory,
};

/** Category slug → icon, for the tiles and photo plates when the DB has no icon name. */
const ICONS_BY_SLUG: Record<string, LucideIcon> = {
  "kabel-provod": Cable,
  "kabelnaya-armatura": Combine,
  "izolyatory-armatura": Shield,
  "armatura-sip": Link2,
  "opory-vl": UtilityPole,
  avtomaty: ToggleRight,
  kommutatsiya: ToggleRight,
  zashchita: ShieldCheck,
  transformatory: Zap,
  vysokovoltnoe: Factory,
  "shchity-korpusa": Server,
  "shiny-metall": RectangleHorizontal,
  elektroustanovochnye: Plug,
  osveshchenie: Lightbulb,
  kip: Gauge,
  instrument: Wrench,
  krepezh: Bolt,
  "szi-gsm": HardHat,
  prochee: Boxes,
};

export function resolveCategoryIcon(name: string | null | undefined, slug?: string): LucideIcon {
  return (name && ICONS[name]) || (slug && ICONS_BY_SLUG[slug]) || Package;
}
