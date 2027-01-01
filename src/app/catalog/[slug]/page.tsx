export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { brandSuffix, productSeoDescription, productSeoTitle } from "@/lib/product-seo-title";
import { brandLabel } from "@/lib/brand-label";
import { siteConfig } from "@/config/site";
import { defaultOgImages } from "@/lib/og-image";
import { availabilityLabels } from "@/config/catalog-sort";
import { landingService, productService } from "@/server/services";
import { landingForProduct } from "@/config/product-landings";
import { buildProductJsonLd, averageRating, productImageUrls } from "@/lib/product-jsonld";
import { formatTenge, tiynToTenge } from "@/lib/money";
import { decodeMark, searchName } from "@/lib/mark-decoder";
import { cableFamilyPage } from "@/lib/product-family";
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
import { MobileBuyBar } from "@/components/product/mobile-buy-bar";
import { PhotoRequest } from "@/components/product/photo-request";
import { RecordRecentlyViewed } from "@/components/recently-viewed/record-recently-viewed";
import { RecentlyViewedSection } from "@/components/recently-viewed/recently-viewed-section";
import { QuoteDialog } from "@/components/common/quote-dialog";
import { productRepository } from "@/server/repositories";
import { catalogSearchHref, slugSearchQuery } from "@/lib/slug-fallback";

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

  const name = searchName(product.title);
  // Two items with one name would be the same line in search results.
  const sameName = (await productService.repeatedTitles()).includes(product.title);
  const title = productSeoTitle(sameName ? `${name}, арт. ${product.sku}` : name);
  const description = productSeoDescription({
    name: `${product.title}${brandSuffix(product.title, product.manufacturer)}`,
    price: product.price !== null ? `От ${formatTenge(product.price)} с НДС` : "Цена по запросу",
    availability: availabilityLabels[product.availability].toLowerCase(),
    sku: product.sku,
  });
  const url = `${siteConfig.url}/catalog/${product.slug}`;
  const images = productImageUrls(product.images);

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title,
      description,
      siteName: siteConfig.name,
      images: images.length ? images.map((url) => ({ url, alt: product.title })) : defaultOgImages,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: images.length ? images : defaultOgImages,
    },
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await productService.getBySlug(slug);
  if (!product) {
    // Old links to a product that was unpublished or renamed: send them to a
    // search for it (similar items, analogs) instead of a dead end.
    const hidden = await productRepository.findTitleBySlug(slug);
    const query = hidden ? hidden.title : slugSearchQuery(slug);
    if (query) permanentRedirect(catalogSearchHref(query));
    notFound();
  }

  const [related, crossSell, analogs, landings] = await Promise.all([
    productService.getRelated(product),
    productService.getCrossSell(product),
    product.availability === "in_stock" ? [] : productService.getAnalogsInStock(product),
    landingService.live(),
  ]);
  const landingSlug = landingForProduct(product.title, product.categorySlug)?.slug;
  const landing = landings.find((item) => item.slug === landingSlug);
  const family = landing
    ? { href: `/produkciya/${landing.slug}`, name: landing.name }
    : cableFamilyPage(product.title, product.categorySlug);
  const markRows = decodeMark(product.title);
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

  const hasDescription = product.description.length > 0;
  const hasDocuments = product.documents.length > 0;
  const docsRequestMessage = `Прошу уточнить наличие паспорта, сертификатов и инструкций для «${product.title}», артикул ${product.sku}, и предоставить доступные документы на предлагаемую модель.`;
  const sections = [
    ...(hasDescription ? [{ id: "description", label: "Описание" }] : []),
    ...(markRows.length ? [{ id: "mark", label: "Расшифровка" }] : []),
    ...(guides.length ? [{ id: "guides", label: "Как выбрать" }] : []),
    { id: "specs", label: "Характеристики" },
    ...(hasDocuments ? [{ id: "documents", label: "Документы" }] : []),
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

      <div className="container pb-24 pt-4 sm:py-6">
        {/* Breadcrumb */}
        <nav
          aria-label="Навигационная цепочка"
          className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground"
        >
          <Link href="/" className="py-2.5 hover:text-primary sm:py-0">
            Главная
          </Link>
          <ChevronRight className="size-4" />
          <Link href="/catalog" className="py-2.5 hover:text-primary sm:py-0">
            Каталог
          </Link>
          <ChevronRight className="size-4" />
          <Link
            href={`/catalog?cat=${product.categorySlug}`}
            className="py-2.5 hover:text-primary sm:py-0"
          >
            {product.category}
          </Link>
          <ChevronRight className="size-4" />
          <span className="hidden font-medium text-primary sm:inline">{product.title}</span>
        </nav>

        {/* Top. Phone order: title → compact photo → price/stock/CTA → photo request.
            Desktop: gallery left, title + sticky purchase panel right. */}
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 sm:mt-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-x-8 lg:gap-y-4">
          <div className="lg:col-start-2 lg:row-start-1">
            {brandLabel(product.manufacturer) && (
              <span className="text-sm font-medium text-signal-700">{product.manufacturer}</span>
            )}
            <h1 className="mt-1 font-display text-xl font-bold leading-tight tracking-tight text-primary sm:text-3xl">
              {product.title}
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Категория:{" "}
              <Link
                href={`/catalog?cat=${product.categorySlug}`}
                className="inline-block py-3 text-steel-700 underline-offset-2 hover:text-signal-700 hover:underline sm:py-0"
              >
                {product.category}
              </Link>
              {family && (
                <>
                  {" · "}
                  <Link
                    href={family.href}
                    className="inline-block py-3 text-steel-700 underline-offset-2 hover:text-signal-700 hover:underline sm:py-0"
                  >
                    {family.name}
                  </Link>
                </>
              )}
            </p>
          </div>

          <div className="lg:col-start-1 lg:row-span-3 lg:row-start-1">
            <ProductGallery
              categorySlug={product.categorySlug}
              images={product.images}
              exampleImage={product.imageIsExample ? product.image : null}
              badge={product.badge}
              title={product.title}
            />
            <div className="mt-4 hidden rounded-xl border border-border bg-card p-4 lg:block">
              <PhotoRequest title={product.title} sku={product.sku} />
            </div>
          </div>

          <div className="lg:sticky lg:top-24 lg:col-start-2 lg:row-start-2 lg:self-start">
            <div id="purchase">
              <PurchasePanel product={product} companyPriceTenge={companyPriceTenge} />
            </div>
            <AnalogsCallout products={analogs} />
          </div>

          <div className="rounded-xl border border-border bg-card p-4 lg:hidden">
            <PhotoRequest title={product.title} sku={product.sku} />
          </div>
        </div>

        <MobileBuyBar
          product={{
            productId: product.id,
            slug: product.slug,
            sku: product.sku,
            title: product.title,
            unit: product.unit,
            priceTenge: companyPriceTenge ?? product.price,
          }}
        />

        {/* Sticky section nav */}
        <div className="mt-10">
          <SectionNav sections={sections} />
        </div>

        {/* Content column (constrained to left track) */}
        <div className="mt-8 max-w-3xl space-y-14 pb-10 lg:pr-8">
          {hasDescription && (
            <section id="description" className="scroll-mt-32">
              <h2 className="font-display text-xl font-bold text-primary">Описание</h2>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-steel-700">
                {product.description.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </section>
          )}

          {markRows.length > 0 && (
            <section id="mark" className="scroll-mt-32">
              <h2 className="font-display text-xl font-bold text-primary">Расшифровка марки</h2>
              <dl className="mt-4 divide-y divide-border rounded-xl border border-border bg-card text-sm">
                {markRows.map(([part, meaning]) => (
                  <div key={part} className="grid grid-cols-[7.5rem_1fr] gap-3 px-4 py-2.5">
                    <dt className="font-medium text-primary [overflow-wrap:anywhere]">{part}</dt>
                    <dd className="text-steel-700">{meaning}</dd>
                  </div>
                ))}
              </dl>
              {family && (
                <Link
                  href={family.href}
                  className="mt-3 inline-block py-1.5 text-sm font-medium text-signal-700 hover:underline"
                >
                  {family.name}: все позиции и цены →
                </Link>
              )}
            </section>
          )}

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
            {!hasDocuments && (
              <QuoteDialog
                triggerLabel="Запросить документы"
                variant="outline"
                className="mt-4 h-auto whitespace-normal text-left"
                defaultMessage={docsRequestMessage}
              />
            )}
          </section>

          {hasDocuments && (
            <section id="documents" className="scroll-mt-32">
              <h2 className="font-display text-xl font-bold text-primary">
                Документы и сертификаты
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Паспорта, сертификаты соответствия и инструкции в формате PDF.
              </p>
              <div className="mt-4">
                <DocumentList documents={product.documents} />
              </div>
            </section>
          )}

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
