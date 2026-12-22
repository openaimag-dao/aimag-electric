import Link from "next/link";

import type { FocusGroup } from "@/config/focus-groups";

/** Homepage block: direct links to the product-family pages of the main directions. */
export function FocusLinks({ groups }: { groups: FocusGroup[] }) {
  return (
    <section className="border-b border-border bg-secondary/20 py-10 sm:py-14">
      <div className="container">
        <h2 className="font-display text-xl font-bold tracking-tight text-primary sm:text-3xl">
          Кабель, изоляторы, траверсы и трансформаторы
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
          Отгружаем со склада в Шымкенте и отправляем по Казахстану. Выберите группу: внутри позиции
          каталога, расшифровка марок и список данных для заявки.
        </p>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map((group) => (
            <div key={group.href}>
              <h3 className="font-semibold text-primary">
                <Link href={group.href} className="inline-block py-1 hover:text-signal-700">
                  {group.name}
                </Link>
              </h3>
              <ul className="mt-1">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      prefetch={false}
                      className="inline-block py-1.5 text-sm text-signal-700 underline-offset-2 hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
