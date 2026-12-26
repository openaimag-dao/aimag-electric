/**
 * Canonical tokenizer shared by the search index (product titles, brands,
 * SKUs, characteristics) and by incoming queries, so both sides are
 * compared in exactly the same form. Pure and dependency-free — unit tested
 * in tokenize.test.ts.
 *
 * What it makes equal:
 *  - case and ё/е; Kazakh letters and their Russian look-alikes (қ/к, ә/а…);
 *  - х / x / X / × / * between numbers → "×" ("3х2.5" = "3*2,5" = "3 x 2,5");
 *  - decimal comma and dot ("2,5" = "2.5");
 *  - a number and its unit, written together or apart, Latin or Cyrillic:
 *    "16А" = "16 А" = "16a" → "16а"; "мм2" = "мм²" = "кв.мм" → "мм2";
 *    "30мА" = "30 ma" → "30ма"; "0,66кВ" → "0.66кв"; "3P" = "3Р" = "3п" → "3p";
 *  - hyphens, dots, slashes, brackets inside marks: "СИП-2" = "СИП2",
 *    "ВА47-29" = "ВА 47 29", "АВТ.ВЫКЛ." = "авт выкл";
 *  - the "нг" suffix of cable marks: "ВВГнг" = "ВВГ нг".
 * Trip curves ("C16") additionally yield the current ("16а"), so "автомат
 * 16А" finds "ВА47-29 C16".
 */

import { foldKazakh } from "@/lib/search/kazakh";

const UNIT_ALIASES: [RegExp, string][] = [
  [/^(?:мм2|мм²|mm2|mm²|кв\.?мм|kv\.?mm|sq\.?mm)$/, "мм2"],
  [/^(?:ма|ma|mа|мa)$/, "ма"],
  [/^(?:ка|ka|кa|kа)$/, "ка"],
  [/^(?:а|a|amp|ампер)$/, "а"],
  [/^(?:ква|kva|kвa)$/, "ква"],
  [/^(?:квт|kw|квт)$/, "квт"],
  [/^(?:кв|kv|кb)$/, "кв"],
  [/^(?:вт|w)$/, "вт"],
  [/^(?:в|v)$/, "в"],
  [/^(?:p|р|п|pol|полюс[а-я]*)$/, "p"],
  [/^(?:мм|mm)$/, "мм"],
  [/^(?:кг|kg)$/, "кг"],
];

/** Unit suffixes as they may follow a number; longest first so "мм2" wins over "мм" and "ма" over "м". */
const UNIT_RE =
  /^(мм2|мм²|mm2|mm²|кв\.?мм|ква|kva|квт|kw|кв|kv|кг|kg|ма|ma|mа|мa|ка|ka|вт|мм|mm|а|a|в|v|w|p|р|п)(?![a-zа-я0-9])/;

const GLUED_UNIT_RE = /^(ва|va)(?![a-zа-я0-9])/;

const CABLE_MARK_NG = /^(а?[бвгджзклмнпрстфхцчшщ]{1,6})нг$/;

/** Trip curve letter before a current: "c16", "с16" (Cyrillic с), "b25", "d40". */
const CURVE_RE = /^[bcdс]$/;

export interface Token {
  /** Canonical text. */
  t: string;
  /** True for numeric tokens (with or without a unit) — never fuzzy/prefix matched. */
  num: boolean;
}

function canonicalUnit(raw: string): string {
  const u = raw.toLowerCase();
  for (const [re, canon] of UNIT_ALIASES) if (re.test(u)) return canon;
  return u;
}

/** Lowercase + ё→е + all separator variants unified — the pre-tokenization text form. */
export function normalizeText(input: string): string {
  return (
    foldKazakh(input)
      .replace(/ё/g, "е")
      .replace(/[“”«»"'`]/g, " ")
      // dimension separator between numbers
      .replace(/(\d)\s*[xх×*]\s*(?=\d)/g, "$1×")
      // decimal comma
      .replace(/(\d),(?=\d)/g, "$1.")
      // кв.мм / кв. мм
      .replace(/кв\.\s*мм/g, "мм2")
      // dots that are not decimal points → space ("авт.выкл." → "авт выкл ")
      .replace(/(^|[^\d])\.|\.(?!\d)/g, "$1 ")
      // everything that isn't a letter, digit, ×, ² or decimal dot separates words
      .replace(/[^a-zа-я0-9×².]+/g, " ")
      .trim()
  );
}

/**
 * Splits normalized text into tokens. Numbers keep a directly following unit
 * ("16а"); letter runs glued to digits are split ("сип2" → "сип", "2").
 */
export function tokenize(input: string): Token[] {
  const text = normalizeText(input);
  const out: Token[] = [];
  // Whether out[i] begins a word of the text (was written apart from the token before).
  const wordStart: boolean[] = [];
  for (const word of text.split(" ")) {
    if (!word) continue;
    let rest = word;
    const firstOfWord = out.length;
    while (rest.length) {
      const num = rest.match(/^\d+(?:\.\d+)?(?:×\d+(?:\.\d+)?)*/);
      if (num) {
        let t = num[0];
        rest = rest.slice(t.length);
        // "15ВА" (volt-amperes) only when glued to the number: a separate
        // "ВА" is the breaker series ("2 ВА47-29"), not a unit.
        const unit = rest.match(UNIT_RE) ?? rest.match(GLUED_UNIT_RE);
        if (unit) {
          t += canonicalUnit(unit[1]);
          rest = rest.slice(unit[1].length);
        } else if (/^\d+$/.test(t)) {
          // Inside a model code ("HGN16A3BM2…") keep "16a3" whole: split, its
          // bare "16" would match a "16 А" query as a current.
          const code = rest.match(/^[a-zа-я]{1,2}\d+/);
          if (code) {
            t += code[0];
            rest = rest.slice(code[0].length);
          }
        }
        out.push({ t, num: true });
        continue;
      }
      const sq = rest.match(/^(?:мм|mm)2(?!\d)/);
      if (sq) {
        out.push({ t: "мм2", num: false });
        rest = rest.slice(sq[0].length);
        continue;
      }
      const letters = rest.match(/^[a-zа-я²]+/);
      if (letters) {
        rest = rest.slice(letters[0].length);
        const w = letters[0];
        const ng = w.match(CABLE_MARK_NG);
        if (ng && w.length >= 4) {
          out.push({ t: ng[1], num: false }, { t: "нг", num: false });
        } else {
          out.push({ t: w, num: false });
        }
        continue;
      }
      // stray "." or "×" — skip one char
      rest = rest.slice(1);
    }
    for (let k = firstOfWord; k < out.length; k++) wordStart[k] = k === firstOfWord;
  }
  // unit written apart from its number: "16 А", "30 мА", "3 Р" → glue;
  // trip curve letter + current: "C16", "С 16" → "c16"
  const glued: Token[] = [];
  for (let i = 0; i < out.length; i++) {
    const cur = out[i];
    const next = out[i + 1];
    if (!cur.num && CURVE_RE.test(cur.t) && next?.num && /^\d{1,4}$/.test(next.t)) {
      const curve = cur.t === "с" ? "c" : cur.t;
      glued.push({ t: `${curve}${next.t}`, num: true });
      i++;
      continue;
    }
    if (
      cur.num &&
      /^\d+(?:\.\d+)?$/.test(cur.t) &&
      next &&
      // only a unit written as its own word: inside a model code
      // ("HGN16A3BM2…") a letter after the digits is not "16 А"
      wordStart[i + 1] &&
      !next.num &&
      UNIT_RE.test(next.t) &&
      next.t.match(UNIT_RE)![1].length === next.t.length
    ) {
      glued.push({ t: cur.t + canonicalUnit(next.t), num: true });
      i++;
      continue;
    }
    glued.push(cur);
  }
  return glued;
}

/** Extra index-only tokens derived from canonical ones: a trip curve also carries its current ("c16" → "16а"). */
export function derivedTokens(tokens: Token[]): Token[] {
  const extra: Token[] = [];
  for (const tok of tokens) {
    const m = tok.t.match(/^[bcd](\d{1,4})$/);
    if (m) extra.push({ t: `${m[1]}а`, num: true });
  }
  return extra;
}

export function tokenStrings(input: string): string[] {
  return tokenize(input).map((t) => t.t);
}

// --- keyboard layout / transliteration fallbacks -------------------------

const EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.`";
const RU = "йцукенгшщзхъфывапролджэячсмитьбюё";

/** "dduu" typed with the English layout active → "ввгг". Returns null when nothing changes. */
export function switchLayout(query: string): string | null {
  const lower = query.toLowerCase();
  if (!/[a-z]/.test(lower)) return null;
  let out = "";
  for (const ch of lower) {
    const i = EN.indexOf(ch);
    out += i >= 0 ? RU[i] : ch;
  }
  return out === lower ? null : out;
}

const TRANSLIT: [string, string][] = [
  ["shch", "щ"],
  ["sch", "щ"],
  ["sh", "ш"],
  ["ch", "ч"],
  ["zh", "ж"],
  ["kh", "х"],
  ["ts", "ц"],
  ["yu", "ю"],
  ["ya", "я"],
  ["yo", "е"],
  ["a", "а"],
  ["b", "б"],
  ["c", "ц"],
  ["d", "д"],
  ["e", "е"],
  ["f", "ф"],
  ["g", "г"],
  ["h", "х"],
  ["i", "и"],
  ["j", "й"],
  ["k", "к"],
  ["l", "л"],
  ["m", "м"],
  ["n", "н"],
  ["o", "о"],
  ["p", "п"],
  ["q", "к"],
  ["r", "р"],
  ["s", "с"],
  ["t", "т"],
  ["u", "у"],
  ["v", "в"],
  ["w", "в"],
  ["x", "кс"],
  ["y", "ы"],
  ["z", "з"],
];

/** "vvg" → "ввг", "sip" → "сип", "uzo" → "узо". Returns null when the query has no Latin letters. */
export function transliterate(query: string): string | null {
  const lower = query.toLowerCase();
  if (!/[a-z]/.test(lower)) return null;
  let out = "";
  let i = 0;
  outer: while (i < lower.length) {
    for (const [lat, cyr] of TRANSLIT) {
      if (lower.startsWith(lat, i)) {
        out += cyr;
        i += lat.length;
        continue outer;
      }
    }
    out += lower[i];
    i++;
  }
  return out;
}

/** Optimal-string-alignment distance, bounded: returns max+1 as soon as it can't be ≤ max. */
export function editDistance(a: string, b: string, max = 1): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev2: number[] = new Array(b.length + 1).fill(0);
  let prev: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur: number[] = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        v = Math.min(v, prev2[j - 2] + 1);
      }
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    for (let j = 0; j <= b.length; j++) prev2[j] = prev[j];
    prev = cur;
  }
  return prev[b.length];
}
