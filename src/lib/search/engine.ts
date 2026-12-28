import { translateKazakh } from "@/lib/search/kazakh";
import {
  derivedTokens,
  editDistance,
  switchLayout,
  tokenize,
  transliterate,
  type Token,
} from "@/lib/search/tokenize";

/**
 * In-memory catalog search engine. Pure (no DB, no Next.js) so it is fully
 * unit-testable — see engine.test.ts. The server builds one SearchIndex
 * from the published catalog (server/services/search-index.ts) and keeps
 * it warm for a few minutes; a few thousand to tens of thousands of short
 * documents fit in a couple of MB.
 *
 * Matching: every query "slot" (a word, a number with unit, or a synonym
 * phrase) must be found in the product — AND semantics — as
 *   exact token (3) > prefix of a word (2) > one typo in a word of 4+
 *   letters (1); numbers only exactly (a bare "16" also matches "16а").
 * Synonym alternatives score ×0.6 (×1 when they are a form of the typed word), characteristics/brand/category tokens
 * ×0.6 of title tokens. Ties: in stock first, then popularity.
 * A mark with its numbers in the typed order (ПГН-5-3, not ПГН-3-5) gets up to +1.
 * Article numbers: an exact SKU match returns only that product; a SKU
 * prefix is ranked first.
 * Kazakh words are reworded into the catalog's Russian terms first, see kazakh.ts.
 * When nothing matches every word, descriptive words stop being required and
 * the mark alone decides ("звено монтажное ПТМ-7-3" → ПТМ-7-3), see searchByMark.
 */

export interface SearchDocInput {
  id: string;
  sku: string;
  title: string;
  /** Brand, category title, type, characteristic values… — matched with lower weight. */
  extra: string[];
  inStock: boolean;
  popularity: number;
}

interface Doc {
  id: string;
  skuNorm: string;
  title: string;
  /** token → best weight (1 = title, 0.6 = extra) */
  tokens: Map<string, number>;
  /** first positions of title tokens, for the "title starts with the mark" bonus */
  titlePos: Map<string, number>;
  /** neighbouring title tokens, so ПГН-5-3 can be told from ПГН-3-5 */
  titlePairs: Set<string>;
  inStock: boolean;
  popularity: number;
}

export interface SearchIndex {
  docs: Doc[];
  /** token → number of docs containing it */
  vocab: Map<string, number>;
  synonyms: Token[][][];
}

export interface SearchOutcome {
  /** Matching product ids, best first. */
  ids: string[];
  /** The query actually used when the literal one found nothing: other layout, transliteration, Kazakh wording, or just the mark. */
  correctedQuery: string | null;
  /** True when ids come from an exact article (SKU) match. */
  exactSku: boolean;
}

const SKIP_WORDS = new Set(["кабель", "провод", "для", "с", "и", "в", "на", "под"]);

export function normalizeSku(s: string): string {
  return s.toLowerCase().replace(/[^a-zа-я0-9]/g, "");
}

const pairKey = (a: Token, b: Token) => `${a.t} ${b.t}`;

/**
 * Neighbouring tokens of the marks in a query: letters followed by two or
 * more numbers ("пгн-5-3" → "пгн 5", "5 3"). Only the last number may carry a
 * unit letter ("7-3а"); a single rating ("автомат 16а") is not a mark.
 */
function markPairs(query: Token[]): string[] {
  const pairs: string[] = [];
  for (let i = 0; i < query.length; i++) {
    if (query[i].num) continue;
    let end = i + 1;
    while (query[end]?.num) {
      end++;
      if (!/^\d+(?:\.\d+)?$/.test(query[end - 1].t)) break;
    }
    if (end - i < 3) continue;
    for (let k = i; k < end - 1; k++) pairs.push(pairKey(query[k], query[k + 1]));
  }
  return pairs;
}

export function buildSearchIndex(inputs: SearchDocInput[], synonymGroups: string[][]): SearchIndex {
  const vocab = new Map<string, number>();
  const docs: Doc[] = inputs.map((p) => {
    const tokens = new Map<string, number>();
    const titlePos = new Map<string, number>();
    const titleTokens = tokenize(p.title);
    const add = (toks: Token[], w: number) => {
      for (const t of toks) if ((tokens.get(t.t) ?? 0) < w) tokens.set(t.t, w);
    };
    let pos = 0;
    for (const t of titleTokens) {
      if (!titlePos.has(t.t)) titlePos.set(t.t, pos);
      if (!SKIP_WORDS.has(t.t)) pos++;
    }
    add(titleTokens, 1);
    add(derivedTokens(titleTokens), 1);
    for (const e of p.extra) {
      const et = tokenize(e);
      add(et, 0.6);
      add(derivedTokens(et), 0.6);
    }
    add(tokenize(p.sku), 0.6);
    for (const t of tokens.keys()) vocab.set(t, (vocab.get(t) ?? 0) + 1);
    return {
      id: p.id,
      skuNorm: normalizeSku(p.sku),
      title: p.title,
      tokens,
      titlePos,
      titlePairs: new Set(titleTokens.slice(1).map((t, i) => pairKey(titleTokens[i], t))),
      inStock: p.inStock,
      popularity: p.popularity,
    };
  });
  const synonyms = synonymGroups
    .map((g) => g.map((phrase) => tokenize(phrase)).filter((toks) => toks.length > 0))
    .filter((g) => g.length > 1);
  return { docs, vocab, synonyms };
}

/** One query position: alternatives (token lists) with a multiplier each. */
interface Slot {
  /** `exact`: a synonym phrase — matched literally, no prefix/typo widening. */
  alts: { toks: Token[]; mult: number; exact?: boolean }[];
}

/**
 * A synonym that is another form of the typed word itself ("автомат" →
 * "автоматический выключатель", "авт выкл"; "щит" → "щиток") names the same
 * thing, so it scores like the word: "Авт.выкл. 3Р 16А" must not rank below
 * "Автомат защиты двигателя" for "автомат 16а". Other members of the group
 * ("ва", "mcb", "ввг" for "кабель медный") stay below a literal match.
 */
function sameWord(phrase: Token[], typed: Token[]): boolean {
  return phrase.some((a) =>
    typed.some(
      (q) =>
        !a.num &&
        !q.num &&
        Math.min(a.t.length, q.t.length) >= 3 &&
        (a.t.startsWith(q.t) || q.t.startsWith(a.t))
    )
  );
}

function phraseHits(query: Token[], at: number, phrase: Token[]): boolean {
  if (at + phrase.length > query.length) return false;
  return phrase.every((p, k) => {
    const q = query[at + k];
    if (q.t === p.t) return true;
    if (q.num || p.num || p.t.length < 5) return false;
    return q.t.startsWith(p.t) || editDistance(q.t, p.t, 1) <= 1;
  });
}

function buildSlots(query: Token[], synonyms: Token[][][]): Slot[] {
  const slots: Slot[] = [];
  let i = 0;
  while (i < query.length) {
    let best: { len: number; group: Token[][]; phrase: number } | null = null;
    synonyms.forEach((group) => {
      group.forEach((phrase, pi) => {
        if (phraseHits(query, i, phrase) && (!best || phrase.length > best.len)) {
          best = { len: phrase.length, group, phrase: pi };
        }
      });
    });
    if (best) {
      const b = best as { len: number; group: Token[][]; phrase: number };
      const original = query.slice(i, i + b.len);
      const phrase = b.group[b.phrase];
      // A typo matched the phrase ("автамат" ≈ "автомат"): search the correct
      // spelling at full weight too, or short synonyms ("ва" — also the unit in
      // "5ВА") would outrank the products the user actually meant.
      const typoFix = phrase.some((p, k) => p.t !== original[k].t);
      slots.push({
        alts: [
          { toks: original, mult: 1 },
          ...(typoFix ? [{ toks: phrase, mult: 1 }] : []),
          ...b.group
            .filter((_, pi) => pi !== b.phrase)
            .map((toks) => ({ toks, mult: sameWord(toks, phrase) ? 1 : 0.6, exact: true })),
        ],
      });
      i += b.len;
    } else {
      if (!SKIP_WORDS.has(query[i].t) || query.length === 1) {
        slots.push({ alts: [{ toks: [query[i]], mult: 1 }] });
      }
      i++;
    }
  }
  return slots;
}

/** For one query token: vocab tokens it matches and with which score. Cached per query. */
function candidates(q: Token, vocab: Map<string, number>): Map<string, number> {
  const out = new Map<string, number>();
  if (vocab.has(q.t)) out.set(q.t, 3);
  if (q.num) {
    const bare = /^\d+(?:\.\d+)?$/.test(q.t);
    const numPart = q.t.match(/^\d+(?:\.\d+)?(?:×\d+(?:\.\d+)?)*/)?.[0] ?? q.t;
    const unit = q.t.slice(numPart.length);
    for (const v of vocab.keys()) {
      if (out.has(v)) continue;
      // bare "16" ↔ "16а"/"16мм2"; "16а" ↔ bare "16" in a title without unit
      if (bare && v.startsWith(q.t) && /^[a-zа-я2]+$/.test(v.slice(q.t.length))) out.set(v, 2);
      // "16а" also matches a bare "16" in a title written without the unit —
      // but not for poles: "1p" ≠ the "1" of "AM1-63L 3P", digits like that
      // are everywhere in model names.
      else if (!bare && v === numPart && unit !== "p") out.set(v, 1.5);
    }
    return out;
  }
  if (q.t.length >= 3) {
    for (const v of vocab.keys())
      if (!out.has(v) && v.length > q.t.length && v.startsWith(q.t)) out.set(v, 2);
  }
  if (q.t.length >= 4) {
    for (const v of vocab.keys()) {
      if (out.has(v) || v.length < 3) continue;
      if (/\d/.test(v)) continue;
      if (editDistance(q.t, v, 1) <= 1) out.set(v, 1);
      // a typo inside a longer word: "автомт" ~ "автоматический"
      else if (
        v.length > q.t.length + 1 &&
        editDistance(q.t, v.slice(0, q.t.length + 1), 1) <= 1 &&
        q.t.length >= 5
      )
        out.set(v, 0.8);
    }
  }
  return out;
}

interface Scored {
  doc: Doc;
  score: number;
  matchedSlots: number;
}

/**
 * The last number of a query may still be being typed: "ввг 3х2" on the way
 * to "3х2,5", "ввг 3х" on the way to any 3-core size. Besides an exact match
 * it then also matches sizes it starts ("3×2" → "3×2.5", "3×25"; "3" →
 * "3×…"), scored below an exact match.
 */
function sizePrefixCandidates(q: Token, vocab: Map<string, number>): Map<string, number> {
  const out = new Map<string, number>();
  if (!q.num || !/^\d+(?:\.\d+)?(?:×\d+(?:\.\d+)?)*$/.test(q.t)) return out;
  const stem = q.t.includes("×") ? q.t : `${q.t}×`;
  for (const v of vocab.keys()) {
    if (v === q.t || !v.startsWith(stem)) continue;
    const rest = v.slice(q.t.length);
    if (/^[\d.×]/.test(rest)) out.set(v, 1.5);
  }
  return out;
}

function scoreDocs(
  index: SearchIndex,
  query: Token[],
  requireAll: boolean,
  lastIsPartial = false
): Scored[] {
  const slots = buildSlots(query, index.synonyms);
  const partialTok = lastIsPartial ? query[query.length - 1] : null;
  const pairs = markPairs(query);
  const cache = new Map<string, Map<string, number>>();
  const cand = (t: Token) => {
    let c = cache.get(t.t);
    if (!c) {
      c = candidates(t, index.vocab);
      if (t === partialTok) {
        for (const [v, sc] of sizePrefixCandidates(t, index.vocab)) if (!c.has(v)) c.set(v, sc);
      }
      cache.set(t.t, c);
    }
    return c;
  };
  const results: Scored[] = [];
  for (const doc of index.docs) {
    let score = 0;
    let matched = 0;
    let titleLead = false;
    for (const slot of slots) {
      let best = 0;
      for (const alt of slot.alts) {
        let altScore = 0;
        let ok = true;
        for (const qt of alt.toks) {
          let tokBest = 0;
          // Synonym phrases match exactly — no prefix/typo widening on top of a synonym
          // ("кабель медный" must not catch "наконечники кабельные медные").
          const pool = alt.exact ? new Map([[qt.t, 3]]) : cand(qt);
          for (const [v, s] of pool) {
            const w = doc.tokens.get(v);
            if (w === undefined) continue;
            const val = s * w;
            if (val > tokBest) tokBest = val;
            const pos = doc.titlePos.get(v);
            if (alt.mult === 1 && s >= 2 && pos !== undefined && pos <= 1 && !qt.num)
              titleLead = true;
          }
          if (tokBest === 0) {
            ok = false;
            break;
          }
          altScore += tokBest;
        }
        if (ok) best = Math.max(best, (altScore / alt.toks.length) * alt.mult);
      }
      if (best > 0) {
        score += best;
        matched++;
      } else if (requireAll) {
        score = -1;
        break;
      }
    }
    if (score <= 0) continue;
    if (titleLead) score += 1;
    // numbers of the mark in the order they were typed: ПГН-5-3 before ПГН-3-5
    if (pairs.length) score += pairs.filter((p) => doc.titlePairs.has(p)).length / pairs.length;
    results.push({ doc, score, matchedSlots: matched });
  }
  return results.sort(
    (a, b) =>
      b.score - a.score ||
      Number(b.doc.inStock) - Number(a.doc.inStock) ||
      b.doc.popularity - a.doc.popularity
  );
}

function runLiteral(index: SearchIndex, query: string): { ids: string[]; exactSku: boolean } {
  const sku = normalizeSku(query);
  if (sku.length >= 3 && /\d/.test(sku)) {
    const exact = index.docs.filter((d) => d.skuNorm === sku);
    if (exact.length) return { ids: exact.map((d) => d.id), exactSku: true };
  }
  const skuPrefix =
    sku.length >= 4 && /\d/.test(sku) && !/\s/.test(query.trim())
      ? index.docs.filter((d) => d.skuNorm.startsWith(sku))
      : [];
  // "ввг 3х" — a size cut off after its separator: search "3" as a size prefix.
  const cut = /\d\s*[xх×*]\s*$/i.test(query);
  const tokens = tokenize(cut ? query.replace(/\s*[xх×*]\s*$/i, "") : query);
  const last = tokens[tokens.length - 1];
  // Only once there is a word before it ("ввг 3"), so a bare "3" stays exact.
  const lastIsPartial = tokens.length > 1 && Boolean(last?.num) && !/\s$/.test(query);
  const scored = scoreDocs(index, tokens, true, lastIsPartial);
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const d of [...skuPrefix, ...scored.map((s) => s.doc)]) {
    if (!seen.has(d.id)) {
      seen.add(d.id);
      ids.push(d.id);
    }
  }
  return { ids, exactSku: false };
}

/** Replace words absent from the catalog by their closest catalog word ("ввгг" → "ввг"). */
export function correctSpelling(index: SearchIndex, query: string): string {
  return tokenize(query)
    .map(({ t, num }) => {
      if (num || index.vocab.has(t) || t.length < 3) return t;
      let best: string | null = null;
      let bestFreq = 0;
      for (const [v, f] of index.vocab) {
        if (/\d/.test(v) || v.length < 3) continue;
        if (editDistance(t, v, 1) <= 1 && f > bestFreq) {
          best = v;
          bestFreq = f;
        }
      }
      return best ?? t;
    })
    .join(" ");
}

/**
 * An ordinary descriptive word ("монтажное", "ушко"), as opposed to a mark.
 * Marks and abbreviations (ВВГ, АПвБбШв, НАС, ИЭК) are short or have at most
 * one vowel; Latin words are brands or models. Neither may ever be dropped.
 */
function isDescriptive(word: string): boolean {
  return word
    .split("-")
    .every(
      (part) => /^[а-яё]{4,}$/i.test(part) && (part.match(/[аеёиоуыэюя]/gi) ?? []).length >= 2
    );
}

/**
 * Second chance for "description + mark" queries copied from a specification:
 * the catalog may name the same part with other words. The mark and all
 * numbers must still match, without synonyms (АВВГ is no answer to АПвБбШв);
 * the description only orders the results.
 */
function searchByMark(index: SearchIndex, query: string): SearchOutcome | null {
  const words = query.split(/[\s,;:()"«»]+(?!\d)|\s+/).filter(Boolean);
  const kept = words.filter((word) => !isDescriptive(word) && !SKIP_WORDS.has(word.toLowerCase()));
  if (kept.length === words.length) return null;
  const mark = kept.join(" ");
  const tokens = tokenize(mark);
  // A bare size or rating ("16А", "3×2,5") without a mark would match unrelated goods.
  if (!tokens.some((t) => t.num) || !tokens.some((t) => !t.num)) return null;
  const found = runLiteral({ ...index, synonyms: [] }, mark);
  if (!found.ids.length) return null;
  const allowed = new Set(found.ids);
  const ranked = scoreDocs(index, tokenize(query), false)
    .filter((s) => allowed.has(s.doc.id))
    .sort((a, b) => b.matchedSlots - a.matchedSlots || b.score - a.score)
    .map((s) => s.doc.id);
  return {
    ids: [...new Set([...ranked, ...found.ids])],
    correctedQuery: mark,
    exactSku: found.exactSku,
  };
}

export function search(index: SearchIndex, query: string): SearchOutcome {
  const q = query.trim();
  if (!q) return { ids: [], correctedQuery: null, exactSku: false };
  const russian = translateKazakh(q);
  if (russian) {
    const r = searchRussian(index, russian);
    if (r.ids.length) return { ...r, correctedQuery: r.correctedQuery ?? russian };
  }
  return searchRussian(index, q);
}

function searchRussian(index: SearchIndex, q: string): SearchOutcome {
  const literal = runLiteral(index, q);
  // A Latin word with only a stray hit or two ("sip" → one SKU) is most likely
  // a transliterated Russian mark — let a reading with clearly more hits win below.
  const weakLatin = /^[a-z\s]+$/i.test(q) && literal.ids.length < 3 && !literal.exactSku;
  if (literal.ids.length && !weakLatin) return { ...literal, correctedQuery: null };
  // Wrong keyboard layout ("dduu") or Latin transliteration ("vvg"). Prefer the
  // reading that consists of real catalog words as typed ("vvg" → "ввг"), over
  // one that also needs a typo fix ("vvg" in Russian layout = "ммп" ≈ "щмп").
  const readings = [switchLayout(q), transliterate(q)]
    .filter((alt): alt is string => Boolean(alt) && alt !== q.toLowerCase())
    .map((alt) => {
      const corrected = correctSpelling(index, alt);
      const fixes = corrected
        .split(" ")
        .filter((w, i) => w !== tokenize(alt).map((t) => t.t)[i]).length;
      return { corrected, fixes };
    })
    .sort((a, b) => a.fixes - b.fixes);
  for (const { corrected } of readings) {
    const r = runLiteral(index, corrected);
    if (r.ids.length > (weakLatin ? literal.ids.length * 3 : 0)) {
      return { ...r, correctedQuery: corrected };
    }
  }
  if (literal.ids.length) return { ...literal, correctedQuery: null };
  return searchByMark(index, q) ?? { ids: [], correctedQuery: null, exactSku: false };
}

export interface SimilarProducts {
  ids: string[];
  /** True when the products share a word with the query; false when they are just the most popular ones. */
  related: boolean;
}

/**
 * Fallback for an empty result: products matching at least one meaningful
 * word of the query (best overlap first), or — when nothing overlaps at all —
 * the most popular in-stock products, flagged `related: false` so the page
 * doesn't present them as «Возможно, вы искали…».
 */
export function similarProducts(index: SearchIndex, query: string, limit = 8): SimilarProducts {
  const partial = scoreDocs(index, tokenize(translateKazakh(query) ?? query), false).sort(
    (a, b) => b.matchedSlots - a.matchedSlots || b.score - a.score
  );
  if (partial.length) return { ids: partial.slice(0, limit).map((s) => s.doc.id), related: true };
  const ids = [...index.docs]
    .sort((a, b) => Number(b.inStock) - Number(a.inStock) || b.popularity - a.popularity)
    .slice(0, limit)
    .map((d) => d.id);
  return { ids, related: false };
}
