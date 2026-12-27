"use client";

import { AddToCartButton } from "@/components/cart/add-to-cart-button";
import { QuoteDialog } from "@/components/common/quote-dialog";
import { Button } from "@/components/ui/button";
import { catalogPrice } from "@/lib/starting-price";
import type { CartItem } from "@/types/cart";

/**
 * Phone-only bar pinned to the bottom of the product page: price · В корзину ·
 * Получить КП, always one tap away while scrolling specs. The page adds
 * bottom padding (pb-24) so it never covers content; the floating WhatsApp
 * button moves above it (see FloatingWhatsApp).
 */
export function MobileBuyBar({ product }: { product: Omit<CartItem, "qty"> }) {
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] backdrop-blur lg:hidden"
      data-mobile-buy-bar
    >
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-base font-bold tabular-nums text-primary">
            {product.priceTenge !== null
              ? catalogPrice(product.title, product.priceTenge)
              : "Цена по запросу"}
          </div>
          {product.priceTenge !== null && (
            <div className="text-[11px] text-muted-foreground">за {product.unit}, с НДС</div>
          )}
        </div>
        <AddToCartButton
          product={product}
          qty={1}
          variant="outline"
          className="h-11 shrink-0 px-3"
          label="В корзину"
        />
        {product.priceTenge === null ? (
          <Button asChild variant="signal" className="h-11 shrink-0 px-3">
            <a href="#quick-price">Узнать цену</a>
          </Button>
        ) : (
          <QuoteDialog
            triggerLabel="Получить КП"
            className="h-11 shrink-0 px-3"
            items={[{ ...product, qty: 1 }]}
          />
        )}
      </div>
    </div>
  );
}
