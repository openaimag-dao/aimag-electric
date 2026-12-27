import { cn } from "@/lib/utils";
import { catalogPrice } from "@/lib/starting-price";

/**
 * Renders a price as "1 240 ₸/м с НДС" or a "по запросу" note when price is null.
 * Pass the title so that starting prices («от …») are marked as such.
 * Pass vatNote={false} where the text next to the price already says it includes VAT.
 */
export function ProductPrice({
  price,
  title,
  unit,
  className,
  vatNote = true,
}: {
  price: number | null;
  title: string;
  unit: string;
  className?: string;
  vatNote?: boolean;
}) {
  if (price === null) {
    return (
      <span className={cn("font-display text-base font-semibold text-steel-600", className)}>
        Цена по запросу
      </span>
    );
  }
  return (
    <span className={cn("font-display font-bold text-primary", className)}>
      {catalogPrice(title, price)}
      {unit && <span className="text-sm font-medium text-muted-foreground">/{unit}</span>}
      {vatNote && (
        <span className="ml-1 whitespace-nowrap text-xs font-normal text-muted-foreground">
          с НДС
        </span>
      )}
    </span>
  );
}
