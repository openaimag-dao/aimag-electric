import type { Metadata } from "next";
import Link from "next/link";
import { translatedAlternates } from "@/i18n/config";
import { siteConfig } from "@/config/site";
import { StaticPage, CompanyRequisites } from "@/components/static/static-page";

export const metadata: Metadata = {
  alternates: translatedAlternates("/kontakty", "ru"),
  title: "Контакты в Шымкенте: адрес, телефон",
  description:
    "Контакты AIMAG ELECTRIC: г. Шымкент, ул. Байтерекова, 202. Телефон +7 (705) 615-17-17. Поставки электротехнической продукции по всему Казахстану.",
};

export default function ContactsPage() {
  return (
    <StaticPage title="Контакты" subtitle="Свяжитесь с нами любым удобным способом">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border p-5">
          <h3 className="mb-1 font-semibold">Телефон</h3>
          <a href="tel:+77056151717" className="inline-block py-2.5 text-lg underline">
            +7 (705) 615-17-17
          </a>
          <p className="mt-1 text-sm text-gray-500">
            Звонки, WhatsApp — по вопросам заказа, доставки и подбора продукции.
          </p>
        </div>
        <div className="rounded-lg border p-5">
          <h3 className="mb-1 font-semibold">Адрес</h3>
          <p>г. Шымкент, ул. Байтерекова, 202</p>
          <p className="mt-1 text-sm text-gray-500">
            Самовывоз — по предварительному согласованию.
          </p>
        </div>
        <div className="rounded-lg border p-5">
          <h3 className="mb-1 font-semibold">Почта и WhatsApp</h3>
          <p>
            <a
              href={`mailto:${siteConfig.contacts.email}`}
              className="inline-block py-2.5 underline"
            >
              {siteConfig.contacts.email}
            </a>
          </p>
          <p>
            <a
              href={`https://wa.me/${siteConfig.contacts.whatsapp}`}
              className="inline-block py-2.5 underline"
            >
              Написать в WhatsApp
            </a>
          </p>
        </div>
        <div className="rounded-lg border p-5">
          <h3 className="mb-1 font-semibold">Часы работы</h3>
          <p>{siteConfig.contacts.workingHours}</p>
          <p className="mt-1 text-sm text-gray-500">
            Заявки с сайта принимаем в любое время, отвечаем в рабочие часы.
          </p>
        </div>
      </div>

      <h2 className="text-xl font-semibold">Для юридических лиц</h2>
      <p>
        Отправьте нам спецификацию или список закупки — подготовим коммерческое предложение и счёт.
        Заявки принимаем по телефону и через форму запроса КП на сайте.
      </p>

      <h2 className="text-xl font-semibold">Что написать в заявке</h2>
      <ul className="list-disc space-y-1.5 pl-5">
        <li>Марку или артикул товара. Если их нет, подойдёт фото таблички или этикетки.</li>
        <li>Количество: для кабеля — метры, для остального — штуки.</li>
        <li>Город доставки и желаемый срок.</li>
        <li>Название компании и БИН, если нужен счёт.</li>
      </ul>
      <p>
        Условия описаны на страницах{" "}
        <Link href="/dostavka" className="underline">
          «Доставка»
        </Link>
        ,{" "}
        <Link href="/oplata" className="underline">
          «Оплата»
        </Link>{" "}
        и{" "}
        <Link href="/vozvrat" className="underline">
          «Возврат»
        </Link>
        . Если список позиций уже готов, его можно вставить в{" "}
        <Link href="/quick-order" className="underline">
          быстрый заказ
        </Link>{" "}
        по артикулам.
      </p>

      <CompanyRequisites />
    </StaticPage>
  );
}
