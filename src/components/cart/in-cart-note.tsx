"use client";

import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

import { useCart } from "@/components/cart/cart-provider";

/** "✓ В корзине: 37 м · Открыть" under add-to-cart, so a buyer sees what is already in the cart. */
export function InCartNote({ productId, unit }: { productId: string; unit: string }) {
  const { items } = useCart();
  const line = items.find((i) => i.productId === productId);
  if (!line) return null;
  const qty = Number.isInteger(line.qty) ? line.qty : String(line.qty).replace(".", ",");
  return (
    <p className="flex items-center justify-center gap-1.5 text-xs text-emerald-700" role="status">
      <CheckCircle2 className="size-3.5 shrink-0" aria-hidden />
      <span>
        В корзине: {qty} {line.unit || unit}
      </span>
      <Link
        href="/cart"
        className="font-medium underline underline-offset-2 hover:text-emerald-900"
      >
        Открыть
      </Link>
    </p>
  );
}
