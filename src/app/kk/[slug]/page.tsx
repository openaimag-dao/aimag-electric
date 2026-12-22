import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ContentBlocks } from "@/components/common/content-blocks";
import { QuoteForm } from "@/components/common/quote-form";
import { SeoBreadcrumbs } from "@/components/common/seo-breadcrumbs";
import { availabilityLabels } from "@/config/catalog-sort";
import { kkPages } from "@/config/kk-pages";
import { siteConfig } from "@/config/site";
import { kkPath, translatedAlternates } from "@/i18n/config";
import { kk } from "@/i18n/dictionaries/kk";
import { buildFaqJsonLd } from "@/lib/faq-jsonld";
import { formatTenge } from "@/lib/money";
import { defaultOgImages } from "@/lib/og-image";
import { catalogService } from "@/server/services";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

const findPage = (slug: string) => kkPages.find((page) => page.path === `/${slug}`);

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const page = findPage((await params).slug);
  if (!page) return { title: "Бет табылмады" };
  return {
    title: page.title,
    description: page.description,
    alternates: translatedAlternates(page.path, "kk"),
    openGraph: {
      images: defaultOgImages,
      title: page.title,
      description: page.description,
      url: `${siteConfig.url}${kkPath(page.path)}`,
      type: "website",
      locale: "kk_KZ",
    },
  };
}

async function loadProducts(marks: string[]) {
  const results = await Promise.all(
    marks.map(async (mark) => {
      const found = await catalogService.searchSuggestions(mark, 48);
      // Search also returns neighbours («ВВГ» finds АВВГ, lugs, other marks); keep the mark itself.
      const wholeMark = new RegExp(`^(?:кабель |провод )?${mark}`, "i");
      return found.filter((item) => wholeMark.test(item.title)).slice(0, 12 / marks.length);
    })
  );
  return results.flat();
}

export default async function KazakhPage({ params }: PageProps) {
  const page = findPage((await params).slug);
  if (!page) notFound();
  const products = page.products ? await loadProducts(page.products.queries) : [];

  return (
    <div className="bg-secondary/20">
      {page.faq.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(buildFaqJsonLd(page.faq)).replace(/</g, "\\u003c"),
          }}
        />
      )}
      <div className="border-b border-border bg-background">
        <div className="container py-8">
          <SeoBreadcrumbs
            items={[
              { name: "Басты бет", href: "/kk" },
              { name: page.name, href: kkPath(page.path) },
            ]}
          />
          <h1 className="mt-4 max-w-3xl font-display text-3xl font-bold tracking-tight text-primary sm:text-4xl">
            {page.h1}
          </h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">{page.intro}</p>
        </div>
      </div>

      <div className="container grid gap-10 py-8 lg:grid-cols-[1fr_26rem]">
        <div className="min-w-0">
          {page.products && products.length > 0 && (
            <section>
              <h2 className="font-display text-xl font-semibold text-primary">
                Каталогтағы тауарлар мен бағалар
              </h2>
              <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
                <table className="w-full text-sm">
                  <thead className="bg-secondary/60 text-left text-xs text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2 font-medium sm:px-4">Атауы</th>
                      <th className="hidden px-4 py-2 font-medium sm:table-cell">Қолжетімділігі</th>
                      <th className="px-3 py-2 text-right font-medium sm:px-4">Бағасы</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product) => (
                      <tr key={product.id} className="border-t border-border">
                        <td className="px-3 py-2.5 sm:px-4">
                          <Link
                            href={`/catalog/${product.slug}`}
                            lang="ru"
                            className="text-primary underline-offset-2 [overflow-wrap:anywhere] hover:text-signal-700 hover:underline"
                          >
                            {product.title}
                          </Link>
                        </td>
                        <td className="hidden whitespace-nowrap px-4 py-2.5 text-muted-foreground sm:table-cell">
                          {kk[availabilityLabels[product.availability]]}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums sm:px-4">
                          {product.price === null
                            ? kk["по запросу"]
                            : `${formatTenge(product.price)}/${product.unit}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Link
                href={page.products.href}
                className="mt-3 inline-block py-1.5 text-sm font-medium text-signal-700 hover:underline"
              >
                Каталогтағы барлық тауарлар (орыс тілінде) →
              </Link>
            </section>
          )}

          <ContentBlocks blocks={page.content} />

          {page.faq.length > 0 && (
            <section className="mt-10">
              <h2 className="font-display text-xl font-semibold text-primary">Жиі сұрақтар</h2>
              <div className="mt-4 space-y-4">
                {page.faq.map((item) => (
                  <div key={item.q} className="rounded-lg border border-border bg-card p-4">
                    <h3 className="font-medium text-primary">{item.q}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <nav aria-label="Басқа беттер" className="mt-10">
            <h2 className="font-display text-xl font-semibold text-primary">Тағы қараңыз</h2>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
              {kkPages
                .filter((other) => other !== page)
                .map((other) => (
                  <li key={other.path}>
                    <Link
                      href={kkPath(other.path)}
                      className="inline-block py-1.5 text-signal-700 underline underline-offset-2"
                    >
                      {other.name}
                    </Link>
                  </li>
                ))}
            </ul>
          </nav>
        </div>

        <aside className="h-fit rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="font-display text-xl font-semibold text-primary">{page.cta.title}</h2>
          <p className="mb-6 mt-2 text-sm text-muted-foreground">{page.cta.text}</p>
          <QuoteForm defaultMessage={page.cta.message} />
        </aside>
      </div>
    </div>
  );
}
