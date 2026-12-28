"use client";

import Link from "next/link";
import { FileSpreadsheet, MessageCircle, PackageX } from "lucide-react";

import { Button } from "@/components/ui/button";
import { QuoteForm } from "@/components/common/quote-form";
import { ProductCard } from "@/components/catalog/product-card";
import { useCatalogFilters } from "@/hooks/use-catalog-filters";
import { activeFilterCount, emptyFilters } from "@/lib/catalog";
import { siteConfig } from "@/config/site";
import type { CatalogProduct } from "@/types/catalog";

/**
 * Zero results. For a search that found nothing at all: an inline «Пришлите
 * спецификацию» form with the query pre-filled, file upload (Excel/PDF/photo)
 * and a WhatsApp link — the visitor always has a next step instead of a dead
 * end — plus fallback products. Products sharing a word with the query come
 * first as «Возможно, вы искали…»; when nothing overlaps they are just the
 * most popular ones, so they go below the form as «Популярные товары».
 */
export function CatalogEmptyState({
  similar = [],
  related = true,
}: {
  similar?: CatalogProduct[];
  related?: boolean;
}) {
  const { filters, commit } = useCatalogFilters();
  const query = filters.q.trim();
  const hasFilters = activeFilterCount({ ...filters, q: "" }) > 0;
  const message = query
    ? `Не нашёл в каталоге: «${query.slice(0, 1500)}». Прошу подобрать позицию или аналог.`
    : undefined;
  const whatsapp = `https://wa.me/${siteConfig.contacts.whatsapp}?text=${encodeURIComponent(
    message ?? "Здравствуйте! Помогите подобрать электротехнику."
  )}`;

  const similarSection = similar.length > 0 && (
    <section aria-labelledby="similar-heading">
      <h2 id="similar-heading" className="font-display text-lg font-semibold text-primary">
        {related ? "Возможно, вы искали…" : "Популярные товары"}
      </h2>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
        {similar.slice(0, 8).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );

  return (
    <div className="space-y-8">
      <div className="rounded-xl border border-dashed border-border bg-card px-4 py-8 text-center sm:px-6">
        <span className="inline-flex size-12 items-center justify-center rounded-full bg-secondary text-steel-500">
          <PackageX className="size-6" />
        </span>
        <h2 className="mt-3 font-display text-lg font-semibold text-primary">
          {query ? `По запросу «${query}» ничего не найдено` : "Под выбранные фильтры нет позиций"}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          {hasFilters
            ? "Попробуйте убрать часть фильтров — или пришлите спецификацию, подберём позицию или аналог."
            : "Проверьте написание или пришлите спецификацию — подберём позицию или аналог и посчитаем КП."}
        </p>
        {hasFilters && (
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => commit({ ...emptyFilters, q: query, sort: filters.sort })}
          >
            {query ? "Убрать фильтры, оставить запрос" : "Сбросить фильтры"}
          </Button>
        )}
      </div>

      {related && similarSection}

      {query && (
        <section
          aria-labelledby="spec-heading"
          className="grid gap-6 rounded-xl border border-border bg-card p-4 sm:p-6 lg:grid-cols-[1fr_1.2fr]"
        >
          <div>
            <span className="inline-flex size-10 items-center justify-center rounded-lg bg-signal/15 text-signal-700">
              <FileSpreadsheet className="size-5" />
            </span>
            <h2 id="spec-heading" className="mt-3 font-display text-lg font-semibold text-primary">
              Пришлите спецификацию
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Приложите Excel, PDF или фото списка — инженер подберёт позиции, аналоги и пришлёт КП.
              Обычно отвечаем в течение рабочего дня.
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row lg:flex-col xl:flex-row">
              <Button asChild className="bg-whatsapp text-white hover:bg-whatsapp-hover">
                <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                  <MessageCircle />
                  Написать в WhatsApp
                </a>
              </Button>
              <Button asChild variant="ghost">
                <Link href="/catalog">Весь каталог</Link>
              </Button>
            </div>
          </div>
          <QuoteForm
            defaultMessage={message}
            messagePlaceholder="Список позиций, количество, город доставки"
          />
        </section>
      )}

      {!related && similarSection}
    </div>
  );
}
