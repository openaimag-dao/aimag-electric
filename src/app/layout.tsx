import type { Metadata } from "next";
import { headers } from "next/headers";
import { Geist_Mono, Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import localFont from "next/font/local";

import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { StorefrontOnly } from "@/components/layout/storefront-only";
import { FloatingWhatsApp } from "@/components/common/floating-whatsapp";
import { Toaster } from "@/components/ui/sonner";
import { SiteAnalytics } from "@/components/analytics/site-analytics";
import { siteConfig } from "@/config/site";
import { buildOrganizationJsonLd } from "@/lib/org-jsonld";
import { AuthProvider } from "@/components/auth/session-provider";
import { CartProvider } from "@/components/cart/cart-provider";
import { FavoritesProvider } from "@/components/favorites/favorites-provider";
import { CompareProvider } from "@/components/compare/compare-provider";
import { RecentlyViewedProvider } from "@/components/recently-viewed/recently-viewed-provider";
import { HtmlLang } from "@/components/layout/language-switcher";
import { defaultLocale, LOCALE_HEADER, locales } from "@/i18n/config";
import { homeService } from "@/server/services/home-service";
import "./globals.css";

const sans = Inter({
  subsets: ["latin", "cyrillic"],
  variable: "--font-sans",
  display: "swap",
});

// Only the "₸" of Inter (1 KB, SIL Open Font License). Google keeps that sign in
// the "latin-ext" files, so every price on a page cost 100 KB of fonts.
const tenge = localFont({
  src: "./fonts/inter-tenge.woff2",
  weight: "100 900",
  variable: "--font-tenge",
  display: "swap",
  // A fallback face would take over all other characters.
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+20B8" }],
});

const display = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
  // Space Grotesk has no Cyrillic. Next's Arial-based fallback would draw it on
  // Windows, so skip that and let Tailwind's stack fall through to Inter.
  adjustFontFallback: false,
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  // Small secondary labels: not worth delaying the main photo.
  preload: false,
});

// JetBrains Mono lacks Ә Ғ Қ Ң Ұ Һ; globals.css switches to this one on Kazakh pages.
const monoKk = Geist_Mono({
  subsets: ["latin", "cyrillic"],
  variable: "--font-mono-kk",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} — купить кабель и изоляторы в Шымкенте`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [
    "кабель ВВГ",
    "кабель АВВГ",
    "провод СИП",
    "изоляторы высоковольтные",
    "кабельная арматура",
    "линейная арматура",
    "высоковольтное оборудование",
    "электротехника Казахстан",
    "B2B поставки",
  ],
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: siteConfig.url,
    title: siteConfig.name,
    description: siteConfig.description,
    siteName: siteConfig.name,
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  formatDetection: {
    telephone: true,
    address: true,
    email: true,
  },
  // Populated once the site is added to Search Console / Яндекс.Вебмастер
  // and a real verification token exists — never a placeholder value.
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION
      ? { google: process.env.GOOGLE_SITE_VERIFICATION }
      : {}),
    ...(process.env.YANDEX_VERIFICATION ? { yandex: process.env.YANDEX_VERIFICATION } : {}),
  },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { organization, website, localBusiness } = buildOrganizationJsonLd();
  const requested = (await headers()).get(LOCALE_HEADER);
  const locale = locales.find((item) => item === requested) ?? defaultLocale;
  const navCategories = await homeService.navCategories();
  return (
    <html
      lang={locale}
      className={`${sans.variable} ${tenge.variable} ${display.variable} ${mono.variable} ${monoKk.variable}`}
    >
      <body className="flex min-h-screen flex-col font-sans">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organization) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(website) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusiness) }}
        />
        <SiteAnalytics />
        <Toaster position="top-center" />
        <AuthProvider>
          <CartProvider>
            <FavoritesProvider>
              <CompareProvider>
                <RecentlyViewedProvider>
                  <HtmlLang />
                  <StorefrontOnly>
                    <Header navCategories={navCategories} />
                  </StorefrontOnly>
                  <main className="flex-1">{children}</main>
                  <StorefrontOnly>
                    <Footer />
                    <FloatingWhatsApp />
                  </StorefrontOnly>
                </RecentlyViewedProvider>
              </CompareProvider>
            </FavoritesProvider>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
