import Link from "next/link";
import { Clock, Download, ShieldCheck, Truck, Package } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { PurchaseActions } from "@/components/product/purchase-actions";
import { CopySku } from "@/components/product/copy-sku";
import { ProductPrice } from "@/components/catalog/product-price";
import { AvailabilityBadge } from "@/components/catalog/availability-badge";
import { formatTenge } from "@/lib/money";
import type { ProductDetail } from "@/types/product-detail";

/** Right-hand purchase panel: price, availability, lead time, and 3 CTAs. */
export function PurchasePanel({
  product,
  companyPriceTenge = null,
}: {
  product: ProductDetail;
  /** This company's negotiated reference price for this product, if the viewer is a logged-in member of a company that has one set — never fabricated, only ever a real staff-entered CompanyPrice row. */
  companyPriceTenge?: number | null;
}) {
  const primaryDoc = product.documents[0];

  // Only facts we actually know — an empty field is omitted, not shown as "уточняется".
  const facts = [
    product.leadTime ? { icon: Clock, label: "Срок поставки", value: product.leadTime } : null,
    { icon: Truck, label: "Доставка", value: "По всему Казахстану" },
    product.warranty ? { icon: ShieldCheck, label: "Гарантия", value: product.warranty } : null,
    product.packaging ? { icon: Package, label: "Отгрузка", value: product.packaging } : null,
  ].filter(Boolean) as { icon: typeof Clock; label: string; value: string }[];

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <AvailabilityBadge status={product.availability} lowStock={product.lowStock} />
        <CopySku sku={product.sku} />
      </div>

      <div className="mt-3 sm:mt-4">
        <ProductPrice
          price={product.price}
          title={product.title}
          unit={product.unit}
          className="text-2xl sm:text-3xl"
          vatNote={false}
        />
        {product.price !== null && (
          <p className="mt-1 text-xs text-muted-foreground">
            Цена с НДС 16%.{" "}
            {product.volumeDiscountMinQty !== null
              ? `При заказе от ${product.volumeDiscountMinQty} ${product.unit} — цена ниже, пришлём в КП.`
              : "Точную стоимость под объём — в КП."}
          </p>
        )}
        {companyPriceTenge !== null && (
          <p className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            Ваша цена по договору:{" "}
            <span className="font-semibold">
              {formatTenge(companyPriceTenge)}/{product.unit}
            </span>
          </p>
        )}
      </div>

      <Separator className="my-4 sm:my-5" />

      {/* Actions */}
      <div className="flex flex-col gap-2.5">
        <PurchaseActions
          product={{
            productId: product.id,
            slug: product.slug,
            sku: product.sku,
            title: product.title,
            unit: product.unit,
            priceTenge: companyPriceTenge ?? product.price,
            image: product.images?.[0] ?? null,
          }}
        />
        {primaryDoc && (
          <Button asChild variant="outline" size="lg" className="w-full">
            <a href={primaryDoc.href} download>
              <Download />
              Скачать PDF
            </a>
          </Button>
        )}
      </div>

      <Separator className="my-5" />

      <dl className="space-y-3">
        {facts.map((fact) => {
          const Icon = fact.icon;
          return (
            // A <div> inside <dl> may hold only <dt>/<dd>, so the icon sits in the <dt>.
            <div key={fact.label} className="relative min-h-9 pl-11">
              <dt className="text-xs text-muted-foreground">
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-0.5 inline-flex size-8 items-center justify-center rounded-lg bg-secondary text-signal-700"
                >
                  <Icon className="size-4" />
                </span>
                {fact.label}
              </dt>
              <dd className="text-sm font-medium text-primary">{fact.value}</dd>
            </div>
          );
        })}
      </dl>

      <nav
        aria-label="Условия покупки"
        className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs"
      >
        <Link
          href="/dostavka"
          className="inline-block py-3 text-steel-700 underline underline-offset-4 hover:text-primary sm:py-0"
        >
          Доставка и самовывоз
        </Link>
        <Link
          href="/oplata"
          className="inline-block py-3 text-steel-700 underline underline-offset-4 hover:text-primary sm:py-0"
        >
          Оплата
        </Link>
        <Link
          href="/garantiya"
          className="inline-block py-3 text-steel-700 underline underline-offset-4 hover:text-primary sm:py-0"
        >
          Гарантия
        </Link>
      </nav>
      <p className="mt-4 text-center text-xs text-muted-foreground">
        Работаем с ТОО, ИП и квазигосударственным сектором
      </p>
    </div>
  );
}
