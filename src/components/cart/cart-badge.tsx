"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";

import { useCart } from "@/components/cart/cart-provider";

/** Header entry point into the project cart, with a live item count. */
export function CartBadge() {
  const { count } = useCart();

  return (
    <Link
      href="/cart"
      aria-label={`Корзина: ${count} позиций`}
      className="relative inline-flex size-11 items-center justify-center rounded-md text-steel-600 transition-colors hover:bg-secondary hover:text-primary xl:size-9"
    >
      <ShoppingCart className="size-5" />
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 inline-flex size-4 items-center justify-center rounded-full bg-signal text-[10px] font-semibold text-steel-950">
          {count > 9 ? "9+" : Math.round(count)}
        </span>
      )}
    </Link>
  );
}
