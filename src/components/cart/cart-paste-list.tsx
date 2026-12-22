"use client";

import * as React from "react";
import Link from "next/link";
import { ClipboardPaste, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useCart } from "@/components/cart/cart-provider";
import { parsePastedSpec } from "@/lib/quick-order-parse";
import { matchPastedSpec } from "@/server/actions/product-lookup-actions";

const PLACEHOLDER = `Скопируйте строки из Excel и вставьте сюда, например:
1	Кабель ВВГнг 3×2,5	KAB-1001	100	м
AVT-1039 5`;

/**
 * "Вставить список": rows copied from Excel/1C straight into the cart. Lines
 * whose article is found go to the cart; the rest are listed so the buyer can
 * send them to the manager for a match.
 */
export interface PasteListState {
  open: boolean;
  text: string;
  unmatched: string[];
}

export const initialPasteListState: PasteListState = { open: false, text: "", unmatched: [] };

/**
 * State lives in the parent: the first added line turns the empty cart into
 * the full one, which renders this panel in a different place — it must keep
 * the leftover (unmatched) lines across that switch.
 */
export function CartPasteList({
  state,
  onChange,
}: {
  state: PasteListState;
  onChange: React.Dispatch<React.SetStateAction<PasteListState>>;
}) {
  const { addItem } = useCart();
  const { open, text, unmatched } = state;
  const setOpen = (open: boolean) => onChange((s) => ({ ...s, open }));
  const setText = (text: string) => onChange((s) => ({ ...s, text }));
  const [pending, setPending] = React.useState(false);
  const textareaId = React.useId();

  async function handleAdd() {
    const lines = parsePastedSpec(text);
    if (lines.length === 0) {
      toast.error("Вставьте хотя бы одну строку с артикулом");
      return;
    }
    setPending(true);
    try {
      const result = await matchPastedSpec(
        lines.map((l) => ({ candidates: l.candidates, qty: l.qty }))
      );
      if (result === null) {
        toast.error("Слишком много запросов подряд — попробуйте через минуту");
        return;
      }
      const missed: string[] = [];
      let added = 0;
      result.forEach((row, i) => {
        if (!row.product) {
          missed.push(lines[i].raw.replace(/\t+/g, " · "));
          return;
        }
        addItem(
          {
            productId: row.product.id,
            slug: row.product.slug,
            sku: row.product.sku,
            title: row.product.title,
            unit: row.product.unit,
            priceTenge: row.product.companyPriceTenge ?? row.product.price,
          },
          row.qty
        );
        added++;
      });
      if (added > 0) {
        toast.success(`Добавлено в корзину: ${added} из ${lines.length}`);
        onChange({
          open: missed.length > 0,
          text: missed.join("\n"),
          unmatched: missed,
        });
      } else {
        onChange((s) => ({ ...s, unmatched: missed }));
        toast.error("Ни один артикул не найден в каталоге");
      }
    } finally {
      setPending(false);
    }
  }

  if (!open) {
    return (
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <ClipboardPaste className="size-4" />
        Вставить список из Excel
      </Button>
    );
  }

  return (
    <div className="w-full rounded-xl border border-border bg-card p-4 text-left">
      <label htmlFor={textareaId} className="text-sm font-semibold text-primary">
        Вставить список позиций
      </label>
      <p className="mt-1 text-xs text-muted-foreground">
        Скопируйте строки из Excel, 1С или PDF: артикул и количество в любых колонках. Найденные
        позиции добавятся в корзину.
      </p>
      <Textarea
        id={textareaId}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={PLACEHOLDER}
        rows={6}
        className="mt-3 font-mono text-sm"
      />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button type="button" onClick={handleAdd} disabled={pending || !text.trim()}>
          {pending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <ClipboardPaste className="size-4" />
          )}
          Добавить в корзину
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Свернуть
        </Button>
      </div>
      {unmatched.length > 0 && (
        <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="font-medium">Не нашли по артикулу: {unmatched.length}</p>
          <p className="mt-1 text-xs">
            Они остались в поле выше. Добавьте их в комментарий к запросу КП или отправьте в
            WhatsApp — подберём позицию или аналог. Для списков по наименованиям есть{" "}
            <Link href="/account/projects/import" className="underline underline-offset-2">
              импорт спецификации
            </Link>
            .
          </p>
        </div>
      )}
    </div>
  );
}
