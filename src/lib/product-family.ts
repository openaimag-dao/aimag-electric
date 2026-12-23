import { industrialCablePages } from "@/config/industrial-cable-pages";
import { foldName, industrialCableMatch } from "@/config/product-landings";

/** Page about the product's cable type, for cables and wires outside `productLandings`. */
export function cableFamilyPage(
  title: string,
  categorySlug: string
): { href: string; name: string } | undefined {
  if (categorySlug !== "kabel-provod") return undefined;
  const name = foldName(title);
  if (/^ПРОВОД .*СИП-/u.test(name)) return { href: "/kabeli-sip", name: "Провод СИП" };
  if (!/^(КАБЕЛЬ |ВВГ)/u.test(name)) return undefined;
  const page = industrialCablePages.find(({ slug }) => industrialCableMatch[slug]?.test(name));
  if (page) return { href: `/promyshlennye-kabeli/${page.slug}`, name: `Кабель ${page.name}` };
  if (/(^| )ВВГ/u.test(name)) return { href: "/kabeli-vvg-avvg", name: "Кабель ВВГ и АВВГ" };
  return undefined;
}
