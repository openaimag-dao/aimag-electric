"use client";

import Link from "next/link";
import { Phone } from "lucide-react";

import { Logo } from "@/components/common/logo";
import { SearchBar } from "@/components/layout/search-bar";
import { MobileCatalogNav } from "@/components/layout/mobile-catalog-nav";
import { MobileNav } from "@/components/layout/mobile-nav";
import { MegaMenu } from "@/components/layout/mega-menu";
import { HeaderHeightVar } from "@/components/layout/header-height-var";
import { QuoteDialog } from "@/components/common/quote-dialog";
import { AccountLink } from "@/components/auth/account-link";
import { CartBadge } from "@/components/cart/cart-badge";
import { FavoritesBadge } from "@/components/favorites/favorites-badge";
import { CompareBadge } from "@/components/compare/compare-badge";
import { siteConfig } from "@/config/site";
import { mainNav } from "@/config/navigation";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { localePath } from "@/i18n/config";
import { useLocale, useT } from "@/i18n/use-t";

export function Header({ navCategories }: { navCategories: { slug: string; title: string }[] }) {
  const t = useT();
  const locale = useLocale();
  const categories = navCategories.map((c) => ({ slug: c.slug, title: t(c.title) }));
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/85 backdrop-blur-md">
      <HeaderHeightVar />
      {/* Utility strip */}
      <div className="hidden border-b border-border/70 bg-primary text-primary-foreground lg:block">
        <div className="container flex h-9 items-center justify-between text-xs">
          <span className="font-mono uppercase tracking-wider text-signal">
            {t("B2B-поставки электротехники")} · {t(siteConfig.contacts.city)}
          </span>
          <div className="flex items-center gap-5">
            <span className="text-primary-foreground/70">
              {t(siteConfig.contacts.workingHours)}
            </span>
            <a
              href={`tel:${siteConfig.contacts.phone.replace(/[\s()-]/g, "")}`}
              className="inline-flex items-center gap-1.5 font-medium hover:text-signal"
            >
              <Phone className="size-3.5" />
              {siteConfig.contacts.phone}
            </a>
            <LanguageSwitcher />
          </div>
        </div>
      </div>

      {/* Main bar */}
      <div className="container flex h-16 items-center gap-4">
        <Logo homeHref={localePath("/", locale)} label={t("AIMAG ELECTRIC — на главную")} />

        <nav
          aria-label={t("Основная навигация")}
          className="ml-4 hidden items-center gap-1 xl:flex"
        >
          {mainNav[locale].map((item) =>
            item.href === "/catalog" ? (
              <MegaMenu
                key={item.href}
                label={item.label}
                allLabel={t("Весь каталог →")}
                href={item.href}
                categories={categories}
              />
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-md px-2 py-2 text-sm font-medium text-steel-600 transition-colors hover:bg-secondary hover:text-primary"
              >
                {item.label}
              </Link>
            )
          )}
        </nav>

        <div className="ml-auto hidden min-w-40 max-w-xs flex-1 xl:block">
          <SearchBar />
        </div>

        <div className="ml-auto hidden items-center gap-2 xl:ml-3 xl:flex">
          <CompareBadge />
          <FavoritesBadge />
          <CartBadge />
          <AccountLink showLabel={false} />
          <QuoteDialog size="sm" />
        </div>

        {/* Below xl: the full desktop nav/search/icon row above doesn't fit
            (verified — logo+nav+icons alone already overflow the header at
            768–1279px, well before search even joins in) — so this range
            uses the hamburger drawer for everything except the cart, which
            must stay reachable without opening it first: otherwise "added
            to cart" has nowhere obvious to go. Compare/favorites stay
            drawer-only; cart is the one action a customer needs mid-browse,
            right after tapping "В корзину". */}
        <div className="ml-auto flex items-center gap-1 xl:hidden">
          <a
            href={`tel:${siteConfig.contacts.phone.replace(/[\s()-]/g, "")}`}
            aria-label={`${t("Позвонить")}: ${siteConfig.contacts.phone}`}
            className="inline-flex size-11 items-center justify-center rounded-md text-primary transition-colors hover:bg-secondary"
          >
            <Phone className="size-5" />
          </a>
          <CartBadge />
        </div>

        <MobileNav />
      </div>
      <div className="container flex items-center gap-2 pb-2 xl:hidden">
        <MobileCatalogNav categories={categories} />
        <SearchBar className="min-w-0 flex-1" placeholder={t("Найти товар")} underHeader />
      </div>
    </header>
  );
}
