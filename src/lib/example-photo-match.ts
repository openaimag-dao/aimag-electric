/**
 * Picks an "example photo" product for a product without its own photo: same
 * section and type is not enough (a "Датчик температуры" is no example for an
 * arc-flash sensor), so the example's title must start with the same word and
 * share at least two words — or, for a one/two-word title, the first word.
 */
export interface ExampleCandidate {
  title: string;
  url: string;
  popularity: number;
}

function stems(title: string): string[] {
  return (
    title
      .toLowerCase()
      .replace(/ё/g, "е")
      .match(/[a-zа-я0-9]+/g) ?? []
  )
    .filter((w) => w.length >= 3 && /[a-zа-я]/.test(w))
    .map((w) => w.slice(0, 5));
}

export function pickExample(
  title: string,
  candidates: ExampleCandidate[]
): ExampleCandidate | null {
  const own = stems(title);
  if (own.length === 0) return null;
  const ownSet = new Set(own);
  let best: { c: ExampleCandidate; score: number } | null = null;
  for (const c of candidates) {
    const theirs = stems(c.title);
    if (theirs[0] !== own[0]) continue;
    const score = new Set(theirs.filter((s) => ownSet.has(s))).size;
    if (score < 2 && own.length > 2) continue;
    if (!best || score > best.score || (score === best.score && c.popularity > best.c.popularity)) {
      best = { c, score };
    }
  }
  return best?.c ?? null;
}
