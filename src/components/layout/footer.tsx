"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, MapPin, Phone } from "lucide-react";

import { Logo } from "@/components/common/logo";
import { QuoteDialog } from "@/components/common/quote-dialog";
import { footerNav, legalNav } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { localePath } from "@/i18n/config";
import { useLocale, useT } from "@/i18n/use-t";

export function Footer() {
  const t = useT();
  const locale = useLocale();
  const year = new Date().getFullYear();
  const tel = siteConfig.contacts.phone.replace(/[\s()-]/g, "");
  // The cart has its own "Получить КП" form with the cart items; the strip's
  // button opened a second, empty quote form below it.
  const pathname = usePathname() ?? "/";
  const onCart = pathname.replace(/^\/(?:kk|en)(?=\/|$)/, "") === "/cart";

  return (
    <footer className="bg-steel-950 text-steel-300">
      {/* Quote strip */}
      {!onCart && (
        <div className="border-b border-steel-800">
          <div className="container flex flex-col items-center justify-between gap-5 py-10 text-center sm:flex-row sm:text-left">
            <div>
              <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
                {t("Готовы посчитать ваш проект?")}
              </h2>
              <p className="mt-1 text-sm text-steel-400">
                {t("Пришлите спецификацию — уточним наличие, цену и срок поставки.")}
              </p>
            </div>
            <QuoteDialog size="lg" />
          </div>
        </div>
      )}

      <div className="container grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo
            variant="light"
            homeHref={localePath("/", locale)}
            label={t("AIMAG ELECTRIC — на главную")}
          />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-steel-400">
            {t(siteConfig.description)}
          </p>
          <ul className="mt-6 space-y-2.5 text-sm">
            <li className="flex items-center gap-2.5">
              <Phone className="size-4 text-signal" />
              <a href={`tel:${tel}`} className="py-1.5 hover:text-white sm:py-0">
                {siteConfig.contacts.phone}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail className="size-4 text-signal" />
              <a href={`mailto:${siteConfig.contacts.email}`} className="hover:text-white">
                {siteConfig.contacts.email}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <MapPin className="size-4 text-signal" />
              {t(
                `г. ${siteConfig.contacts.address.addressLocality}, ${siteConfig.contacts.address.streetAddress}`
              )}
            </li>
          </ul>
        </div>

        {footerNav[locale].map((group) => (
          <div key={group.title}>
            <h3 className="font-mono text-xs font-semibold uppercase tracking-widest text-steel-400">
              {group.title}
            </h3>
            <ul className="mt-4 space-y-0.5 text-sm sm:space-y-2.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-block py-1.5 text-steel-300 transition-colors hover:text-signal sm:py-0"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-steel-800">
        <div className="container flex flex-col items-center justify-between gap-2 py-6 text-xs text-steel-400 sm:flex-row">
          <p>
            © {year} {siteConfig.name}. {t("Все права защищены.")}
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            {legalNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-block py-1.5 hover:text-white sm:py-0"
              >
                {t(item.label)}
              </Link>
            ))}
          </div>
          <p className="font-mono uppercase tracking-wider">
            {t("Электротехника для бизнеса и промышленности")}
          </p>
        </div>
      </div>
    </footer>
  );
}
