"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Search, Loader2, FolderOpen, History, TrendingUp, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { catalogPrice } from "@/lib/starting-price";
import { isPreOptimizedImage } from "@/lib/images";
import { availabilityLabels } from "@/config/catalog-sort";
import {
  searchSuggestions,
  logSearchClick,
  type SearchSuggestions,
} from "@/server/actions/search-actions";
import { QuoteDialog } from "@/components/common/quote-dialog";
import {
  POPULAR_SEARCHES,
  addRecentSearch,
  clearRecentSearches,
  readRecentSearches,
} from "@/lib/recent-searches";
import { useT } from "@/i18n/use-t";

interface SearchBarProps {
  className?: string;
  onSubmitted?: () => void;
  /** Visual variant: the header's compact field or the homepage hero's large one. */
  variant?: "header" | "hero";
  placeholder?: string;
  /**
   * For the narrow field of the phone header: suggestions take the whole width
   * of the screen under the header. Anywhere else they hang under the field.
   */
  underHeader?: boolean;
}

const UNDER_HEADER = "max-sm:fixed max-sm:inset-x-3 max-sm:top-[var(--header-h,7.25rem)]";

const DEBOUNCE_MS = 200;
const MIN_QUERY_LENGTH = 2;
const EMPTY: SearchSuggestions = { products: [], categories: [], correctedQuery: null, total: 0 };

type Row =
  | { kind: "category"; slug: string; title: string; count: number }
  | { kind: "product"; slug: string }
  | { kind: "all" };

/**
 * Catalog search with live suggestions (categories + products with price and
 * stock, keyboard ↑/↓/Enter/Esc). The form is a plain GET to /catalog with
 * name="q", so Enter works before hydration and without JavaScript too —
 * the query is never lost (it used to be read from React state only).
 */
export function SearchBar({
  className,
  onSubmitted,
  variant = "header",
  placeholder,
  underHeader = false,
}: SearchBarProps) {
  const t = useT();
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [data, setData] = React.useState<SearchSuggestions>(EMPTY);
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [activeIndex, setActiveIndex] = React.useState(-1);
  const [recent, setRecent] = React.useState<string[]>([]);
  // The empty-box panel opens on a tap/click or ↓ only — not on programmatic
  // focus (a drawer auto-focusing its search must not cover the drawer).
  const [startersRequested, setStartersRequested] = React.useState(false);
  const requestStarters = () => {
    setRecent(readRecentSearches());
    setStartersRequested(true);
    setOpen(true);
  };

  const rootRef = React.useRef<HTMLFormElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const debounceRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestIdRef = React.useRef(0);
  const listId = React.useId();

  // Text typed before hydration lives only in the DOM — adopt it.
  React.useEffect(() => {
    const v = inputRef.current?.value;
    if (v) setQuery(v);
  }, []);

  React.useEffect(() => {
    const q = query.trim();
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (q.length < MIN_QUERY_LENGTH) {
      setData(EMPTY);
      setLoading(false);
      return;
    }

    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      const requestId = ++requestIdRef.current;
      try {
        const found = await searchSuggestions(q);
        if (requestId !== requestIdRef.current) return; // a newer keystroke already superseded this request
        setData(found);
        setActiveIndex(-1);
      } finally {
        if (requestId === requestIdRef.current) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query]);

  React.useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setStartersRequested(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const q = query.trim();
  const rows: Row[] = [
    ...data.categories.map((c) => ({ kind: "category" as const, ...c })),
    ...data.products.map((p) => ({ kind: "product" as const, slug: p.slug })),
    ...(data.total > 0 ? [{ kind: "all" as const }] : []),
  ];

  function close() {
    setOpen(false);
    setStartersRequested(false);
    onSubmitted?.();
  }

  function goToCatalog(text: string, category?: string) {
    setRecent(addRecentSearch(text));
    const params = new URLSearchParams({ q: text });
    if (category) params.set("cat", category);
    router.push(`/catalog?${params.toString()}`);
    close();
  }

  function activate(row: Row) {
    if (row.kind === "product") {
      void logSearchClick(q, row.slug);
      router.push(`/catalog/${row.slug}`);
      close();
    } else if (row.kind === "category") {
      goToCatalog(q, row.slug);
    } else {
      goToCatalog(q);
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Read the field itself, not state: robust to input that arrived before hydration.
    const text = String(new FormData(e.currentTarget).get("q") ?? "").trim();
    if (!text) {
      inputRef.current?.focus();
      return;
    }
    if (activeIndex >= 0 && rows[activeIndex]) return activate(rows[activeIndex]);
    goToCatalog(text);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      setOpen(false);
      setStartersRequested(false);
      return;
    }
    if (e.key === "ArrowDown" && q.length === 0) {
      e.preventDefault();
      requestStarters();
      return;
    }
    if (!open || rows.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % rows.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? rows.length - 1 : i - 1));
    }
  }

  const showDropdown = open && q.length >= MIN_QUERY_LENGTH;
  // Empty box: recent searches from this browser and a few that always find plenty.
  const showStarters = open && startersRequested && q.length === 0;
  const optionId = (i: number) => `${listId}-opt-${i}`;
  const hero = variant === "hero";

  return (
    <form
      ref={rootRef}
      action="/catalog"
      method="get"
      onSubmit={handleSubmit}
      role="search"
      className={cn(
        "relative w-full",
        hero &&
          "flex items-center gap-2 rounded-xl border border-steel-700 bg-white/95 p-1.5 shadow-2xl shadow-black/20 focus-within:border-signal focus-within:ring-2 focus-within:ring-signal/40",
        className
      )}
    >
      <Search
        className={cn(
          "pointer-events-none text-muted-foreground",
          hero
            ? "ml-2.5 size-5 shrink-0 text-steel-400"
            : "absolute left-3 top-1/2 size-4 -translate-y-1/2"
        )}
        aria-hidden
      />
      <input
        ref={inputRef}
        type="search"
        name="q"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onPointerDown={requestStarters}
        onKeyDown={handleKeyDown}
        placeholder={placeholder ?? t("Поиск по каталогу")}
        aria-label={t("Поиск по каталогу")}
        role="combobox"
        aria-expanded={showDropdown}
        aria-controls={listId}
        aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
        aria-autocomplete="list"
        autoComplete="off"
        enterKeyHint="search"
        className={cn(
          hero
            ? "h-11 w-full min-w-0 bg-transparent text-base text-primary placeholder:text-steel-400 focus:outline-none sm:text-sm"
            : "h-11 w-full rounded-md border border-input bg-secondary/60 pl-9 pr-9 text-base text-primary shadow-sm placeholder:text-muted-foreground placeholder-shown:pr-2 focus-visible:border-signal focus-visible:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm xl:h-10"
        )}
      />
      {loading && !hero && (
        <Loader2
          className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground"
          aria-hidden
        />
      )}
      {hero && (
        <button
          type="submit"
          className="inline-flex h-11 shrink-0 items-center rounded-lg bg-signal px-4 text-sm font-semibold text-steel-950 hover:bg-signal/90"
        >
          {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : t("Найти")}
        </button>
      )}

      {showStarters && (
        <div
          className={cn(
            // Half a phone screen: the keyboard covers the rest.
            "absolute left-0 right-0 top-full z-50 mt-1 overflow-y-auto overscroll-contain rounded-md border border-input bg-card p-3 text-left shadow-lg max-sm:max-h-[45dvh] sm:min-w-72",
            underHeader && UNDER_HEADER
          )}
        >
          {recent.length > 0 && (
            <div className="mb-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <History className="size-3.5" aria-hidden />
                  {t("Недавние запросы")}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    clearRecentSearches();
                    setRecent([]);
                  }}
                  className="inline-flex min-h-8 items-center gap-1 px-1 text-xs text-muted-foreground hover:text-red-600"
                >
                  <X className="size-3" aria-hidden />
                  {t("Очистить")}
                </button>
              </div>
              <ul>
                {recent.map((r) => (
                  <li key={r}>
                    <button
                      type="button"
                      onClick={() => goToCatalog(r)}
                      className="flex min-h-10 w-full items-center gap-2 rounded px-2 text-left text-sm text-primary hover:bg-secondary/60"
                    >
                      <Search className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                      <span className="truncate">{r}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <span className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <TrendingUp className="size-3.5" aria-hidden />
            {t("Часто ищут")}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {POPULAR_SEARCHES.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => goToCatalog(p)}
                className="inline-flex min-h-9 items-center rounded-full border border-border bg-secondary/50 px-3 text-xs font-medium text-primary hover:border-signal hover:bg-signal/10"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      )}
      {showDropdown && (
        <div
          id={listId}
          role="listbox"
          aria-label={t("Подсказки поиска")}
          className={cn(
            "absolute left-0 right-0 top-full z-50 mt-1 max-h-[70vh] overflow-y-auto overflow-x-hidden overscroll-contain rounded-md border border-input bg-card text-left shadow-lg max-sm:max-h-[45dvh] sm:min-w-72",
            underHeader && UNDER_HEADER
          )}
        >
          {data.correctedQuery && (
            <p className="border-b border-input/60 px-3 py-2 text-xs text-muted-foreground">
              {t("Показаны результаты по запросу")} «
              <span className="font-medium text-primary">{data.correctedQuery}</span>»
            </p>
          )}
          {rows.length > 0
            ? rows.map((row, i) => {
                const active = i === activeIndex;
                const common = {
                  id: optionId(i),
                  role: "option" as const,
                  "aria-selected": active,
                  onMouseEnter: () => setActiveIndex(i),
                };
                if (row.kind === "category") {
                  return (
                    <button
                      key={`c-${row.slug}`}
                      type="button"
                      {...common}
                      onClick={() => activate(row)}
                      className={cn(
                        "flex min-h-11 w-full items-center gap-3 border-b border-input/60 px-3 py-2 text-sm hover:bg-secondary/60",
                        active && "bg-secondary/60"
                      )}
                    >
                      <FolderOpen className="size-4 shrink-0 text-signal-700" aria-hidden />
                      <span className="min-w-0 flex-1 truncate text-primary">
                        «{q}» {t("в разделе")} <span className="font-medium">{t(row.title)}</span>
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">{row.count}</span>
                    </button>
                  );
                }
                if (row.kind === "all") {
                  return (
                    <button
                      key="all"
                      type="button"
                      {...common}
                      onClick={() => activate(row)}
                      className={cn(
                        "block min-h-11 w-full px-3 py-2 text-left text-xs font-medium text-signal-700 hover:bg-secondary/60",
                        active && "bg-secondary/60"
                      )}
                    >
                      {t("Показать все результаты")} ({data.total}) →
                    </button>
                  );
                }
                const r = data.products.find((p) => p.slug === row.slug)!;
                return (
                  <Link
                    key={r.slug}
                    href={`/catalog/${r.slug}`}
                    {...common}
                    onClick={() => {
                      void logSearchClick(q, r.slug);
                      close();
                    }}
                    className={cn(
                      "flex min-h-11 items-center gap-3 border-b border-input/60 px-3 py-2 text-sm hover:bg-secondary/60",
                      active && "bg-secondary/60"
                    )}
                  >
                    <div className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded bg-secondary/40">
                      {r.image ? (
                        <Image
                          src={r.image}
                          alt=""
                          fill
                          className="object-contain p-0.5"
                          sizes="36px"
                          unoptimized={isPreOptimizedImage(r.image)}
                        />
                      ) : (
                        <Search className="size-4 text-muted-foreground" aria-hidden />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="line-clamp-2 font-medium leading-snug text-primary">
                        {r.title}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        {t("арт.")} {r.sku} ·{" "}
                        <span className={r.availability === "in_stock" ? "text-emerald-700" : ""}>
                          {t(availabilityLabels[r.availability])}
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 whitespace-nowrap text-right text-xs font-semibold text-primary">
                      {r.price !== null
                        ? catalogPrice(r.title, r.price, t("от {price}"))
                        : t("по запросу")}
                      {r.price !== null && (
                        <span className="block text-[11px] font-normal text-muted-foreground">
                          {t("с НДС")}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })
            : !loading && (
                <div className="px-3 py-4 text-center">
                  <p className="text-sm text-muted-foreground">
                    {t("Ничего не найдено по")} «{q}»
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("Пришлите спецификацию — подберём позицию или аналог.")}
                  </p>
                  <div className="mt-3">
                    <QuoteDialog
                      triggerLabel={t("Отправить запрос")}
                      variant="outline"
                      size="sm"
                      defaultMessage={`${t("Не нашёл в каталоге:")} «${q}»`}
                    />
                  </div>
                </div>
              )}
        </div>
      )}
    </form>
  );
}
