export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { siteConfig } from "@/config/site";
import { availabilityLabels } from "@/config/catalog-sort";
import { productService } from "@/server/services";
import { buildProductJsonLd, averageRating, productImageUrls } from "@/lib/product-jsonld";
import { formatTenge, tiynToTenge } from "@/lib/money";
import { productGuides } from "@/lib/product-guides";
import { currentUser } from "@/server/auth/session";
import { companyAdminRepository, companyPriceAdminRepository } from "@/server/repositories/admin";
import { ProductGallery } from "@/components/product/product-gallery";
import { PurchasePanel } from "@/components/product/purchase-panel";
import { SectionNav } from "@/components/product/section-nav";
import { SpecTable } from "@/components/product/spec-table";
import { DocumentList } from "@/components/product/document-list";
import { Reviews } from "@/components/product/reviews";
import { RelatedProducts } from "@/components/product/related-products";
import { AnalogsCallout } from "@/components/product/analogs-callout";
import { RecordRecentlyViewed } from "@/components/recently-viewed/record-recently-viewed";
import { RecentlyViewedSection } from "@/components/recently-viewed/recently-viewed-section";
import { QuoteDialog } from "@/components/common/quote-dialog";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/** Pre-render every product page at build time (SSG). */
// Pages render on-demand from the DB (force-dynamic). To pre-render at
// build time instead, return slugs here and switch off force-dynamic.
export async function generateStaticParams() {
  return [] as { slug: string }[];
}

/** Per-product SEO metadata. */
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await productService.getBySlug(slug);
  if (!product) return { title: "Товар не найден" };

  const priceText = product.price !== null ? `от ${formatTenge(product.price)}` : "цена по запросу";
  // Commercial-intent template: city + "цена" match how buyers search
  // («купить ВВГ 3х1,5 Шымкент цена»); the layout appends « · AIMAG ELECTRIC».
  const title = `${product.title} — купить в Шымкенте, цена`;
  const brand =
    product.manufacturer && product.manufacturer.toLowerCase() !== "без бренда"
      ? `, ${product.manufacturer}`
      : "";
  const description = `${product.title}${brand}. ${priceText}, ${availabilityLabels[
    product.availability
  ].toLowerCase()}. Склад в Шымкенте, доставка по Казахстану 1–3 дня. Артикул ${product.sku}. Запросите КП онлайн.`;
  const url = `${siteConfig.url}/catalog/${product.slug}`;
  const images = productImageUrls(product.images);

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title,
      description,
      siteName: siteConfig.name,
      images: images.map((url) => ({ url, alt: product.title })),
    },
    twitter: {
      card: images.length ? "summary_large_image" : "summary",
      title,
      description,
      images,
    },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await productService.getBySlug(slug);
  if (!product) notFound();

  const related = await productService.getRelated(product);
  const crossSell = await productService.getCrossSell(product);
  const analogs =
    product.availability === "in_stock" ? [] : await productService.getAnalogsInStock(product);
  const avgRating = averageRating(product.reviews);
  const guides = productGuides(product.title);

  // A logged-in company member's negotiated reference price, if staff has
  // set one — real data only, never guessed: resolved through the same
  // Quote.userId -> CompanyMember -> Company path used in /admin/quotes, so
  // an anonymous visitor or a user on no company simply sees no company
  // price, which is correct, not a bug. One bulk lookup covers the current
  // product plus every related product below, rather than N queries.
  const user = await currentUser();
  const membership = user ? await companyAdminRepository.forUser(user.id) : null;
  const companyPriceByProductId = new Map<string, number>();
  if (membership) {
    const companyPrices = await companyPriceAdminRepository.forCompaniesAndProducts(
      [membership.companyId],
      [product.id, ...related.map((r) => r.id), ...crossSell.map((r) => r.id)]
    );
    for (const cp of companyPrices) {
      companyPriceByProductId.set(cp.productId, tiynToTenge(cp.amountTiyn));
    }
  }
  const companyPriceTenge = companyPriceByProductId.get(product.id) ?? null;
  const relatedWithCompanyPrices = related.map((r) => ({
    ...r,
    companyPriceTenge: companyPriceByProductId.get(r.id) ?? null,
  }));
  const crossSellWithCompanyPrices = crossSell.map((r) => ({
    ...r,
    companyPriceTenge: companyPriceByProductId.get(r.id) ?? null,
  }));

  const sections = [
    { id: "description", label: "Описание" },
    ...(guides.length ? [{ id: "guides", label: "Как выбрать" }] : []),
    { id: "specs", label: "Характеристики" },
    { id: "documents", label: "Документы" },
    ...(product.reviews.length ? [{ id: "reviews", label: "Отзывы" }] : []),
    ...(crossSellWithCompanyPrices.length ? [{ id: "cross-sell", label: "С этим покупают" }] : []),
    { id: "related", label: "Похожие" },
  ];

  const { productLd, breadcrumbLd } = buildProductJsonLd(product, avgRating);
  return (
    <div className="bg-secondary/20">
      {productLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productLd).replace(/</g, "\\u003c") }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c") }}
      />
      <RecordRecentlyViewed productId={product.id} />

      <div className="container py-6">
        {/* Breadcrumb */}
        <nav
          aria-label="Навигационная цепочка"
          className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground"
        >
          <Link href="/" className="hover:text-primary">
            Главная
          </Link>
          <ChevronRight className="size-4" />
          <Link href="/catalog" className="hover:text-primary">
            Каталог
          </Link>
          <ChevronRight className="size-4" />
          <Link href={`/catalog?cat=${product.categorySlug}`} className="hover:text-primary">
            {product.category}
          </Link>
          <ChevronRight className="size-4" />
          <span className="font-medium text-primary">{product.title}</span>
        </nav>

        {/* Top: gallery + purchase panel */}
        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div>
            <ProductGallery
              categorySlug={product.categorySlug}
              images={product.images}
              badge={product.badge}
              title={product.title}
            />
            <div className="mt-4 rounded-xl border border-border bg-card p-4">
              <p className="text-sm text-muted-foreground">
                Нужны фото товара и маркировки перед закупкой?
              </p>
              <QuoteDialog
                triggerLabel="Запросить фото и маркировку"
                variant="outline"
                className="mt-3 h-auto whitespace-normal text-left"
                defaultMessage={`Прошу предоставить фото товара и маркировки на «${product.title}», артикул ${product.sku}, и уточнить соответствие предлагаемой модели заказу.`}
              />
            </div>
          </div>

          <div className="lg:row-span-2">
            <div className="lg:sticky lg:top-24">
              <div className="mb-4">
                <span className="text-sm font-medium text-signal-700">{product.manufacturer}</span>
                <h1 className="mt-1 font-display text-2xl font-bold leading-tight tracking-tight text-primary sm:text-3xl">
                  {product.title}
                </h1>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  Категория:{" "}
                  <Link
                    href={`/catalog?cat=${product.categorySlug}`}
                    className="text-steel-700 underline-offset-2 hover:text-signal-700 hover:underline"
                  >
                    {product.category}
                  </Link>
                </p>
              </div>
              <PurchasePanel product={product} companyPriceTenge={companyPriceTenge} />
              <AnalogsCallout products={analogs} />
            </div>
          </div>
        </div>

        {/* Sticky section nav */}
        <div className="mt-10">
          <SectionNav sections={sections} />
        </div>

        {/* Content column (constrained to left track) */}
        <div className="mt-8 max-w-3xl space-y-14 pb-10 lg:pr-8">
          <section id="description" className="scroll-mt-32">
            <h2 className="font-display text-xl font-bold text-primary">Описание</h2>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-steel-700">
              {product.description.length ? (
                product.description.map((para, i) => <p key={i}>{para}</p>)
              ) : (
                <div className="rounded-xl border border-border bg-card p-5">
                  <p>
                    Подробное описание пока не добавлено. Запросите характеристики и документы на «
                    {product.title}» (артикул {product.sku}) перед заказом.
                  </p>
                  <QuoteDialog
                    triggerLabel="Уточнить характеристики и документы"
                    variant="outline"
                    className="mt-4 h-auto whitespace-normal text-left"
                    defaultMessage={`Прошу уточнить характеристики и доступные документы на «${product.title}», артикул ${product.sku}.`}
                  />
                </div>
              )}
            </div>
          </section>

          {guides.length > 0 && (
            <section
              id="guides"
              className="scroll-mt-32 rounded-xl border border-border bg-card p-5"
            >
              <h2 className="font-display text-xl font-bold text-primary">Как подготовить заказ</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Проверьте параметры конкретной модели и условия поставки перед заказом.
              </p>
              <ul className="mt-4 space-y-2 text-sm">
                {guides.map((guide) => (
                  <li key={guide.href}>
                    <Link
                      href={guide.href}
                      className="text-steel-700 underline underline-offset-2 hover:text-signal-700"
                    >
                      {guide.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section id="specs" className="scroll-mt-32">
            <h2 className="font-display text-xl font-bold text-primary">
              Технические характеристики
            </h2>
            <div className="mt-4">
              <SpecTable groups={product.specGroups} />
            </div>
          </section>

          <section id="documents" className="scroll-mt-32">
            <h2 className="font-display text-xl font-bold text-primary">Документы и сертификаты</h2>
            {product.documents.length > 0 ? (
              <>
                <p className="mt-2 text-sm text-muted-foreground">
                  Паспорта, сертификаты соответствия и инструкции в формате PDF.
                </p>
                <div className="mt-4">
                  <DocumentList documents={product.documents} />
                </div>
              </>
            ) : (
              <div className="mt-4 rounded-xl border border-border bg-card p-5">
                <p className="text-sm leading-relaxed text-steel-700">
                  Документы пока не опубликованы. Уточните наличие паспорта, сертификатов и
                  инструкций для конкретной модели перед закупкой.
                </p>
                <QuoteDialog
                  triggerLabel="Запросить документы на товар"
                  variant="outline"
                  className="mt-4 h-auto whitespace-normal text-left"
                  defaultMessage={`Прошу уточнить наличие паспорта, сертификатов и инструкций для «${product.title}», артикул ${product.sku}, и предоставить доступные документы на предлагаемую модель.`}
                />
              </div>
            )}
          </section>

          {product.reviews.length > 0 && (
            <section id="reviews" className="scroll-mt-32">
              <h2 className="font-display text-xl font-bold text-primary">Отзывы</h2>
              <div className="mt-4">
                <Reviews reviews={product.reviews} />
              </div>
            </section>
          )}
        </div>

        {/* Cross-sell — full width, complementary categories (e.g. cable → lugs/clips) */}
        {crossSellWithCompanyPrices.length > 0 && (
          <section id="cross-sell" className="scroll-mt-32 border-t border-border pt-12">
            <h2 className="font-display text-2xl font-bold tracking-tight text-primary">
              С этим покупают
            </h2>
            <p className="mt-2 text-muted-foreground">
              Обычно требуется вместе с «{product.title}» для монтажа.
            </p>
            <div className="mt-8">
              <RelatedProducts products={crossSellWithCompanyPrices} />
            </div>
          </section>
        )}

        {/* Related — full width */}
        <section id="related" className="scroll-mt-32 border-t border-border pt-12">
          <h2 className="font-display text-2xl font-bold tracking-tight text-primary">
            Похожие товары
          </h2>
          <p className="mt-2 text-muted-foreground">
            Из категории «{product.category}» с близкими параметрами.
          </p>
          <div className="mt-8">
            <RelatedProducts products={relatedWithCompanyPrices} />
          </div>
        </section>

        <div className="mt-12">
          <RecentlyViewedSection excludeProductId={product.id} />
        </div>
      </div>
    </div>
  );
}
