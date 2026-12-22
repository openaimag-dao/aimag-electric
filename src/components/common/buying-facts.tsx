import Link from "next/link";

import { DELIVERY_CITIES } from "@/config/delivery-cities";
import { siteConfig } from "@/config/site";

/**
 * «Где купить» in plain facts: who sells, where the warehouse is, where it
 * ships and how to order. Written for people and for assistants that quote a
 * page, so it repeats only facts already stated on /kontakty and /dostavka.
 */
export function BuyingFacts({ subject, supply }: { subject: string; supply?: string }) {
  const { contacts } = siteConfig;
  const rows = [
    ...(supply ? [["В каталоге", supply] as const] : []),
    [
      "Склад и офис",
      `г. ${contacts.address.addressLocality}, ${contacts.address.streetAddress}. ${contacts.workingHours}`,
    ] as const,
    ["Кому продаём", "Юридическим лицам и ИП: счёт, коммерческое предложение, договор"] as const,
  ];
  return (
    <section className="mt-10 rounded-xl border border-border bg-card p-4 sm:p-6">
      <h2 className="font-display text-xl font-semibold text-primary">
        {subject}: купить в Шымкенте и с доставкой по Казахстану
      </h2>
      <dl className="mt-4 space-y-3 text-sm leading-relaxed">
        {rows.map(([term, text]) => (
          <div key={term} className="sm:grid sm:grid-cols-[10rem_1fr] sm:gap-4">
            <dt className="font-medium text-primary">{term}</dt>
            <dd className="text-muted-foreground">{text}</dd>
          </div>
        ))}
        <div className="sm:grid sm:grid-cols-[10rem_1fr] sm:gap-4">
          <dt className="font-medium text-primary">Доставка</dt>
          <dd className="text-muted-foreground">
            Самовывоз в Шымкенте или транспортной компанией:{" "}
            {DELIVERY_CITIES.map((city, i) => (
              <span key={city.slug}>
                {i > 0 && ", "}
                <Link
                  href={`/dostavka/${city.slug}`}
                  prefetch={false}
                  className="text-signal-700 underline-offset-2 hover:underline"
                >
                  {city.name}
                </Link>
              </span>
            ))}{" "}
            и другие города.
          </dd>
        </div>
        <div className="sm:grid sm:grid-cols-[10rem_1fr] sm:gap-4">
          <dt className="font-medium text-primary">Как заказать</dt>
          <dd className="text-muted-foreground">
            Пришлите марку, количество и город:{" "}
            <a
              href={`tel:${contacts.phone.replace(/[\s()-]/g, "")}`}
              className="whitespace-nowrap text-signal-700 underline-offset-2 hover:underline"
            >
              {contacts.phone}
            </a>
            ,{" "}
            <a
              href={`mailto:${contacts.email}`}
              className="text-signal-700 underline-offset-2 hover:underline"
            >
              {contacts.email}
            </a>
            . Менеджер подтвердит цену, наличие и срок.
          </dd>
        </div>
      </dl>
    </section>
  );
}
