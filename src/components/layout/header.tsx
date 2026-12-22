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
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";

export function Header({
  locale,
  dict,
  navCategories,
}: {
  locale: Locale;
  dict: Dictionary;
  navCategories: { slug: string; title: string }[];
}) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/85 backdrop-blur-md">
      <HeaderHeightVar />
      {/* Utility strip */}
      <div className="hidden border-b border-border/70 bg-primary text-primary-foreground lg:block">
        <div className="container flex h-9 items-center justify-between text-xs">
          <span className="font-mono uppercase tracking-wider text-signal">
            B2B-поставки электротехники · {siteConfig.contacts.city}
          </span>
          <div className="flex items-center gap-5">
            <span className="text-primary-foreground/70">{siteConfig.contacts.workingHours}</span>
            <a
              href={`tel:${siteConfig.contacts.phone.replace(/[\s()-]/g, "")}`}
              className="inline-flex items-center gap-1.5 font-medium hover:text-signal"
            >
              <Phone className="size-3.5" />
              {siteConfig.contacts.phone}
            </a>
          </div>
        </div>
      </div>

      {/* Main bar */}
      <div className="container flex h-16 items-center gap-4">
        <Logo />

        <nav aria-label="Основная навигация" className="ml-4 hidden items-center gap-1 xl:flex">
          {dict.nav.map((item) =>
            item.href === "/catalog" ? (
              <MegaMenu
                key={item.href}
                label={item.label}
                href={item.href}
                categories={navCategories}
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

        {/* LanguageSwitcher (RU/KZ) is intentionally not rendered — see
            src/i18n/dictionaries/kk.ts: only 5 nav labels have a draft
            Kazakh translation, the rest of the site stays in Russian, so
            showing the toggle would make switching to "Қазақша" look
            broken rather than unfinished. Re-add it once kk.ts has a real,
            reviewed translation of product/blog/static-page copy. */}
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
            aria-label={`Позвонить: ${siteConfig.contacts.phone}`}
            className="inline-flex size-11 items-center justify-center rounded-md text-primary transition-colors hover:bg-secondary"
          >
            <Phone className="size-5" />
          </a>
          <CartBadge />
        </div>

        <MobileNav dict={dict} />
      </div>
      <div className="container flex items-center gap-2 pb-2 xl:hidden">
        <MobileCatalogNav categories={navCategories} locale={locale} />
        <SearchBar className="min-w-0 flex-1" placeholder="Найти товар" />
      </div>
    </header>
  );
}
