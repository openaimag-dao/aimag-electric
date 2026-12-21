import { QuoteDialog } from "@/components/common/quote-dialog";

/** "Нужны фото товара и маркировки?" — secondary request, placed below the purchase panel. */
export function PhotoRequest({ title, sku }: { title: string; sku: string }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:flex-col lg:items-start">
      <p className="text-sm text-muted-foreground">
        Нужны фото товара и маркировки перед закупкой?
      </p>
      <QuoteDialog
        triggerLabel="Запросить фото и маркировку"
        variant="outline"
        className="h-auto min-h-11 whitespace-normal text-left"
        defaultMessage={`Прошу предоставить фото товара и маркировки на «${title}», артикул ${sku}, и уточнить соответствие предлагаемой модели заказу.`}
      />
    </div>
  );
}
