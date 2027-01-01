const LOOKALIKES: Record<string, string> = {
  A: "А",
  B: "В",
  C: "С",
  E: "Е",
  H: "Н",
  K: "К",
  M: "М",
  O: "О",
  P: "Р",
  T: "Т",
  X: "Х",
  Y: "У",
};

/** Catalog names mix Latin and Cyrillic look-alikes («PB3» and «РВЗ»), so both sides are folded to Cyrillic. */
export function foldName(value: string): string {
  return value
    .toLocaleUpperCase("ru-RU")
    .replace(/[ABCEHKMOPTXY]/g, (letter) => LOOKALIKES[letter])
    .replace(/\s+/g, " ")
    .trim();
}

/** A pattern for names passed through foldName(). */
export const foldedPattern = (source: string) =>
  new RegExp(
    source.replace(/[ABCEHKMOPTXY]/g, (letter) => LOOKALIKES[letter]),
    "u"
  );
