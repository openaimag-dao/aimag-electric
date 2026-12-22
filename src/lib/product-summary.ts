import type { SpecRow } from "@/types/product-detail";

const MAX_FACTS = 6;

/**
 * Product text for cards with no description in the database: what the product
 * family is plus the parameters already filled in on the card. Nothing is
 * inferred. Without a known family it returns []: the parameters alone would
 * only repeat the specification table.
 */
export function productSummary({
  title,
  note,
  specs,
}: {
  title: string;
  /** One sentence about the product family (config/product-landings.ts). */
  note?: string;
  specs: SpecRow[];
}): string[] {
  if (!note) return [];
  const facts = specs
    // "0" is an unfilled number, and "Тип" repeats what the title already says.
    .filter(({ label, value }) => label !== "Тип" && !/^0(\s|$)/.test(value))
    .slice(0, MAX_FACTS)
    .map(
      ({ label, value }) =>
        `${label.toLocaleLowerCase("ru-RU")} — ${value.replace(/(\d)\.(?=\d)/g, "$1,")}`
    );
  return facts.length ? [note, `${title}: ${facts.join("; ")}.`] : [note];
}
