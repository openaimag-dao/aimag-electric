import { toast } from "sonner";

/** Data-quality findings after a save: a warning, never a block (see lib/catalog-quality-rules.ts). */
export function showQualityWarnings(warnings: string[] | undefined) {
  if (!warnings?.length) return;
  toast.warning("Проверьте данные товара", {
    description: warnings.join("\n"),
    duration: 12_000,
  });
}
