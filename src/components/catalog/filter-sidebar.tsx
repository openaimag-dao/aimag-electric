"use client";

import * as React from "react";
import { Loader2, X } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { FacetCheckboxList } from "@/components/catalog/facet-checkbox-list";
import { PriceFilter } from "@/components/catalog/price-filter";
import { useCatalogFilters } from "@/hooks/use-catalog-filters";
import { activeFilterCount, emptyFilters, type CatalogFacets } from "@/lib/catalog";

/** Every filter section starts expanded — they are few per category now. */
const sectionId = (key: string) => `f-${key}`;
const DEFAULT_OPEN = [
  "categories",
  "price",
  "availability",
  ...[
    "catalogType",
    "manufacturers",
    "material",
    "cores",
    "crossSection",
    "voltage",
    "cableMark",
    "execution",
    "ratedCurrent",
    "poles",
    "curve",
    "breakingCapacity",
    "leakageCurrent",
    "coilVoltage",
    "power",
    "thread",
    "length",
    "busSize",
    "shrinkSize",
    "currentRatio",
    "modules",
    "ipRating",
  ].map(sectionId),
];

export function FilterSidebar({ facets }: { facets: CatalogFacets }) {
  const { filters, update, toggle, toggleNum, toggleAttr, selectCategory, commit, isPending } =
    useCatalogFilters();
  const active = activeFilterCount(filters);
  // "Сменить" opens the full category list for the category it was pressed in;
  // navigating to another category collapses it again by itself.
  const [categoriesOpenFor, setCategoriesOpenFor] = React.useState<string | null>(null);
  const allCategoriesShown =
    categoriesOpenFor !== null && categoriesOpenFor === filters.categories[0];
  const setAllCategoriesShown = (open: boolean) =>
    setCategoriesOpenFor(open ? (filters.categories[0] ?? null) : null);

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-sm font-semibold text-primary">Фильтры</h2>
          {isPending && (
            <Loader2
              className="size-3.5 animate-spin text-muted-foreground"
              aria-label="Загрузка"
            />
          )}
          {active > 0 && (
            <span className="inline-flex size-5 items-center justify-center rounded-full bg-signal text-[11px] font-bold text-steel-950">
              {active}
            </span>
          )}
        </div>
        {active > 0 && (
          <button
            type="button"
            onClick={() => commit({ ...emptyFilters, sort: filters.sort })}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-red-600"
          >
            <X className="size-3.5" />
            Сбросить
          </button>
        )}
      </div>

      <Accordion type="multiple" defaultValue={DEFAULT_OPEN} className="px-4">
        {/* Категории (hidden when the current result has none, e.g. an empty search) */}
        {(facets.categories.length > 0 || filters.categories.length > 0) && (
          <AccordionItem value="categories">
            <AccordionTrigger>Категории</AccordionTrigger>
            <AccordionContent>
              {filters.categories.length > 0 && !allCategoriesShown ? (
                // A category is picked: show it in one line so the filters that
                // matter inside it (current, poles…) are not pushed below the fold.
                <div className="flex items-center justify-between gap-2 rounded-md bg-signal/10 px-3 py-2">
                  <span className="min-w-0 text-sm font-medium text-primary">
                    {facets.categories.find((c) => c.value === filters.categories[0])?.label ??
                      filters.categories[0]}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAllCategoriesShown(true)}
                    className="inline-flex min-h-11 shrink-0 items-center text-xs font-medium text-signal-700 hover:underline"
                  >
                    Сменить
                  </button>
                </div>
              ) : (
                <>
                  {filters.categories.length > 0 && (
                    <button
                      type="button"
                      onClick={() => selectCategory(null)}
                      className="mb-1 inline-flex min-h-11 items-center gap-1 px-2 text-xs font-medium text-signal-700 hover:underline"
                    >
                      ← Все категории
                    </button>
                  )}
                  <FacetCheckboxList
                    mode="single"
                    options={facets.categories}
                    selected={filters.categories}
                    onToggle={(v) => {
                      setAllCategoriesShown(false);
                      selectCategory(v);
                    }}
                    collapseAfter={8}
                  />
                </>
              )}
            </AccordionContent>
          </AccordionItem>
        )}

        {/* Per-category filters, in the order config/category-filters.ts sets */}
        {facets.layout.map((key) => {
          const section = (title: string, body: React.ReactNode, show: boolean): React.ReactNode =>
            show ? (
              <AccordionItem key={key} value={sectionId(key)}>
                <AccordionTrigger>{title}</AccordionTrigger>
                <AccordionContent>{body}</AccordionContent>
              </AccordionItem>
            ) : null;
          switch (key) {
            case "manufacturers":
              return section(
                "Производитель",
                <FacetCheckboxList
                  options={facets.manufacturers}
                  selected={filters.manufacturers}
                  onToggle={(v) => toggle("manufacturers", v)}
                />,
                facets.manufacturers.length > 0
              );
            case "material":
              return section(
                "Материал",
                <FacetCheckboxList
                  options={facets.materials}
                  selected={filters.materials}
                  onToggle={(v) => toggle("materials", v)}
                />,
                facets.materials.length > 0
              );
            case "cores":
              return section(
                "Количество жил",
                <FacetCheckboxList
                  options={facets.cores}
                  selected={filters.cores}
                  onToggle={(v) => toggleNum("cores", v)}
                  collapseAfter={8}
                />,
                facets.cores.length > 0
              );
            case "crossSection":
              return section(
                "Сечение, мм²",
                <FacetCheckboxList
                  options={facets.crossSections}
                  selected={filters.crossSections}
                  onToggle={(v) => toggleNum("crossSections", v)}
                  collapseAfter={8}
                />,
                facets.crossSections.length > 0
              );
            case "voltage":
              return section(
                "Напряжение, кВ",
                <FacetCheckboxList
                  options={facets.voltages}
                  selected={filters.voltages}
                  onToggle={(v) => toggleNum("voltages", v)}
                />,
                facets.voltages.length > 0
              );
            default: {
              const facet = facets.dynamicAttributes.find((f) => f.key === key);
              if (!facet) return null;
              return section(
                `${facet.name}${facet.unit ? `, ${facet.unit}` : ""}`,
                <FacetCheckboxList
                  options={facet.options}
                  selected={filters.attrs[facet.key] ?? []}
                  onToggle={(v) => toggleAttr(facet.key, v)}
                  collapseAfter={key === "catalogType" ? 10 : 8}
                />,
                true
              );
            }
          }
        })}

        {/* Цена */}
        <AccordionItem value="price">
          <AccordionTrigger>Цена с НДС, ₸</AccordionTrigger>
          <AccordionContent>
            <PriceFilter
              bounds={facets.priceBounds}
              valueMin={filters.priceMin}
              valueMax={filters.priceMax}
              onApply={(min, max) => update((prev) => ({ ...prev, priceMin: min, priceMax: max }))}
            />
          </AccordionContent>
        </AccordionItem>

        {/* Наличие */}
        <AccordionItem value="availability" className="border-b-0">
          <AccordionTrigger>Наличие</AccordionTrigger>
          <AccordionContent>
            <label
              htmlFor="in-stock-only"
              className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-secondary/70"
            >
              <Checkbox
                id="in-stock-only"
                checked={filters.inStockOnly}
                onCheckedChange={() =>
                  update((prev) => ({ ...prev, inStockOnly: !prev.inStockOnly }))
                }
              />
              <span className="text-steel-700">Только в наличии</span>
            </label>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <Separator />
      <p className="px-4 py-3 text-xs text-muted-foreground">
        Не нашли позицию? Отправьте спецификацию — подберём аналог и посчитаем КП.
      </p>
    </div>
  );
}
