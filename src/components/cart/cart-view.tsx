"use client";

import * as React from "react";
import Link from "next/link";
import { Trash2, ShoppingCart } from "lucide-react";

import { Button } from "@/components/ui/button";
import { QuoteForm } from "@/components/common/quote-form";
import { SaveAsProjectButton } from "@/components/cart/save-as-project-button";
import {
  CartPasteList,
  initialPasteListState,
  type PasteListState,
} from "@/components/cart/cart-paste-list";
import { CartTools } from "@/components/cart/cart-tools";
import { QuantityInput } from "@/components/catalog/quantity-input";
import { ProductThumbnail } from "@/components/catalog/product-thumbnail";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useCart } from "@/components/cart/cart-provider";
import { RecentlyViewedSection } from "@/components/recently-viewed/recently-viewed-section";
import { formatTenge } from "@/lib/money";
import { catalogPrice } from "@/lib/starting-price";
import { pluralPositions } from "@/lib/plural";

export function CartView() {
  const { items } = useCart();
  return (
    <>
      <CartContents />
      <RecentlyViewedSection
        excludeProductIds={items.map((item) => item.productId)}
        className="mt-12"
      />
    </>
  );
}

function CartContents() {
  const { items, totalTenge, hasUnpricedItems, removeItem, setQty, clear } = useCart();
  const hasPricedItems = items.some((item) => item.priceTenge !== null);
  const [requesting, setRequesting] = React.useState(false);
  const [paste, setPaste] = React.useState<PasteListState>(initialPasteListState);

  if (items.length === 0 && !requesting) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border py-16 text-center">
        <ShoppingCart className="size-10 text-muted-foreground" />
        <div>
          <p className="font-display text-lg font-semibold text-primary">Корзина пуста</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Добавляйте товары из каталога кнопкой «В корзину» — соберите спецификацию и запросите
            одно КП на все позиции.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button asChild variant="signal">
            <Link href="/catalog">Перейти в каталог</Link>
          </Button>
          <CartPasteList state={paste} onChange={setPaste} />
        </div>
        <p className="text-xs text-muted-foreground">
          Есть список артикулов? Скопируйте строки из Excel — позиции добавятся в корзину сразу.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-3">
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-secondary/30 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-3 sm:justify-start">
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-primary">{items.length}</span>{" "}
              {pluralPositions(items.length)} в спецификации
            </p>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button
                  type="button"
                  className="inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap px-1 text-xs text-muted-foreground hover:text-red-600"
                  aria-label="Очистить корзину"
                >
                  <Trash2 className="size-3.5" aria-hidden />
                  Очистить
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Очистить корзину?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Все позиции ({items.length}) будут удалены. Перед этим можно скачать
                    спецификацию в Excel.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Отмена</AlertDialogCancel>
                  <AlertDialogAction onClick={clear}>Очистить</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
          <CartTools items={items} />
        </div>

        <CartPasteList state={paste} onChange={setPaste} />
        {items.map((item) => (
          <div
            key={item.productId}
            className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href={`/catalog/${item.slug}`}
                aria-hidden
                tabIndex={-1}
                className="size-14 shrink-0 overflow-hidden rounded-lg border border-border"
              >
                <ProductThumbnail
                  categorySlug=""
                  imageUrl={item.image}
                  alt=""
                  size="sm"
                  className="h-full w-full"
                />
              </Link>
              <div className="min-w-0">
                <Link
                  href={`/catalog/${item.slug}`}
                  className="font-medium text-primary hover:text-signal-700"
                >
                  {item.title}
                </Link>
                <p className="mt-0.5 font-mono text-xs text-muted-foreground">Арт. {item.sku}</p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <QuantityInput
                value={item.qty}
                onChange={(qty) => setQty(item.productId, qty)}
                unit={item.unit}
              />

              <span className="w-28 text-right text-sm font-semibold text-primary">
                {item.priceTenge !== null
                  ? catalogPrice(item.title, item.priceTenge * item.qty)
                  : "по запросу"}
              </span>

              <button
                type="button"
                aria-label="Удалить из корзины"
                className="-m-3 inline-flex size-11 shrink-0 items-center justify-center text-muted-foreground hover:text-red-600 sm:m-0 sm:size-9"
                onClick={() => removeItem(item.productId)}
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
        ))}

        {items.length > 0 && (
          <div
            className="rounded-xl border border-border bg-secondary/40 p-4"
            role="status"
            aria-label="Итог корзины"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-muted-foreground">
                {hasUnpricedItems && hasPricedItems
                  ? "Сумма позиций с ценой"
                  : "Предварительный итог"}
              </span>
              <span className="font-display text-xl font-bold text-primary">
                {hasPricedItems ? formatTenge(totalTenge) : "Стоимость по запросу"}
              </span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              {hasUnpricedItems ? "Стоимость позиций без цены уточним в КП. " : ""}
              {hasPricedItems ? "С НДС 16%, без доставки. " : ""}
              Итоговую стоимость и наличие подтвердим в коммерческом предложении.
            </p>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm lg:sticky lg:top-24 lg:self-start">
        <h2 className="font-display text-lg font-semibold text-primary">Получить КП</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Инженер проверит наличие и пришлёт коммерческое предложение со всеми позициями.
        </p>
        <div className="mt-4">
          <QuoteForm
            items={items}
            onSuccess={() => {
              setRequesting(true);
              clear();
            }}
          />
        </div>
        <div className="mt-4 border-t border-border pt-4">
          <SaveAsProjectButton items={items} />
        </div>
      </div>
    </div>
  );
}
