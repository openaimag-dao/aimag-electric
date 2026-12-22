import Link from "next/link";

import { SectionHeading } from "@/components/common/section-heading";
import { features } from "@/config/features";

/**
 * Advantages. A light, editorial grid — the first tile is emphasized to give
 * the section a focal point rather than a flat list of equal cells.
 */
export function Features() {
  return (
    <section className="border-b border-border bg-secondary/30 py-12 sm:py-20 md:py-24">
      <div className="container">
        <SectionHeading
          eyebrow="Почему AIMAG"
          title="Условия для бизнеса и промышленности"
          description="Подберём позиции по вашей спецификации и согласуем условия поставки."
        />

        <div className="mt-6 grid gap-3 sm:mt-12 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, i) => {
            const Icon = feature.icon;
            const emphasized = i === 0;
            return (
              <div
                key={feature.title}
                className={[
                  "group relative flex flex-col overflow-hidden rounded-2xl border p-4 transition-all hover:-translate-y-0.5 hover:shadow-lg sm:p-7",
                  emphasized
                    ? "border-transparent bg-steel-950 text-white md:row-span-2 md:justify-between"
                    : "border-border bg-card",
                ].join(" ")}
              >
                {emphasized && (
                  <div className="conductor-grid absolute inset-0 opacity-40" aria-hidden />
                )}
                <div className="relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 sm:block">
                  <span
                    className={[
                      "row-span-3 inline-flex size-10 items-center justify-center rounded-xl transition-colors sm:size-12",
                      emphasized
                        ? "bg-signal text-steel-950"
                        : "bg-steel-950 text-signal group-hover:bg-signal group-hover:text-steel-950",
                    ].join(" ")}
                  >
                    <Icon className="size-5 sm:size-6" />
                  </span>
                  <h3
                    className={[
                      "font-display font-semibold sm:mt-5",
                      emphasized
                        ? "text-base text-white sm:text-xl"
                        : "text-base text-primary sm:text-lg",
                    ].join(" ")}
                  >
                    {feature.title}
                  </h3>
                  <p
                    className={[
                      "mt-1 text-sm leading-relaxed sm:mt-2",
                      emphasized ? "text-steel-300" : "text-muted-foreground",
                    ].join(" ")}
                  >
                    {feature.description}
                  </p>
                  {feature.href && (
                    <Link
                      href={feature.href}
                      className="mt-1 inline-block py-2 text-sm font-semibold text-signal-700 underline-offset-2 hover:underline"
                    >
                      Подробнее об услуге →
                    </Link>
                  )}
                </div>
                {emphasized && (
                  <p className="relative mt-8 hidden font-mono text-xs uppercase tracking-wider text-signal sm:block">
                    Шымкент · поставки по Казахстану
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
