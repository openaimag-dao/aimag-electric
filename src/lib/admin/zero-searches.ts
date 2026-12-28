export interface ZeroSearchRow {
  query: string;
  page: string | null;
  createdAt: Date;
}

export interface ZeroSearchGroup {
  /** The most recent spelling of the query, as the client typed it. */
  query: string;
  /** How many times it was searched with nothing found. */
  count: number;
  lastAt: Date;
  /** Page of the most recent search. */
  page: string | null;
}

/** Case, spacing and stray quotes don't make a different query. */
export function zeroSearchKey(query: string): string {
  return query
    .toLowerCase()
    .replace(/[«»"“”„']/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Collapses the raw «nothing found» log into one row per query, most
 * searched first. Drops empty queries and template placeholders such as
 * `{search_term_string}` that bots copy from the site's structured data.
 * Rows are expected newest first, as the repository returns them.
 */
export function groupZeroSearches(rows: ZeroSearchRow[]): ZeroSearchGroup[] {
  const groups = new Map<string, ZeroSearchGroup>();
  for (const row of rows) {
    const key = zeroSearchKey(row.query);
    if (!key || /^\{.*\}$/.test(key)) continue;
    const group = groups.get(key);
    if (group) {
      group.count += 1;
      if (row.createdAt > group.lastAt) {
        group.lastAt = row.createdAt;
        group.query = row.query.trim();
        group.page = row.page;
      }
    } else {
      groups.set(key, {
        query: row.query.trim(),
        count: 1,
        lastAt: row.createdAt,
        page: row.page,
      });
    }
  }
  return [...groups.values()].sort(
    (a, b) => b.count - a.count || b.lastAt.getTime() - a.lastAt.getTime()
  );
}
