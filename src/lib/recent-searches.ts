/** Last catalog searches typed in the header, kept in this browser only. */
const KEY = "aimag-recent-searches";
const MAX = 6;

export function readRecentSearches(): string[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw)
      ? raw.filter((s): s is string => typeof s === "string").slice(0, MAX)
      : [];
  } catch {
    return [];
  }
}

export function addRecentSearch(query: string): string[] {
  const q = query.trim().slice(0, 80);
  if (!q) return readRecentSearches();
  const next = [
    q,
    ...readRecentSearches().filter((s) => s.toLowerCase() !== q.toLowerCase()),
  ].slice(0, MAX);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage blocked — just no history */
  }
  return next;
}

export function clearRecentSearches(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** Queries that reliably find a lot — offered in the empty search box. */
export const POPULAR_SEARCHES = [
  "ВВГнг 3×2,5",
  "автомат 16А",
  "УЗО 30мА",
  "пускатель",
  "трансформатор тока",
  "изолятор",
  "наконечник",
  "СИП",
];
