import type { Metadata } from "next";
import Link from "next/link";

import { CategoryPhotoTile } from "@/components/catalog/category-tiles";
import { QuoteDialog } from "@/components/common/quote-dialog";
import { QuoteForm } from "@/components/common/quote-form";
import { SectionHeading } from "@/components/common/section-heading";
import { Button } from "@/components/ui/button";
import { isSecondaryCategory } from "@/config/category-filters";
import { kkMainPages } from "@/config/kk-pages";
import { siteConfig } from "@/config/site";
import { getHeroStats } from "@/config/stats";
import { kkPath, translatedAlternates } from "@/i18n/config";
import { kk } from "@/i18n/dictionaries/kk";
import { defaultOgImages } from "@/lib/og-image";
import { homeService } from "@/server/services";

export const dynamic = "force-dynamic";

const TITLE = "Кабель және электротехника сатып алу — Шымкент, Қазақстан";
const DESCRIPTION =
  "ВВГ, АВВГ кабелі, СИП сымы, оқшаулағыштар, автоматты ажыратқыштар және жоғары вольтты жабдық. Каталог бағалармен, коммерциялық ұсыныс, Қазақстан бойынша жеткізу.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: translatedAlternates("/", "kk"),
  openGraph: {
    images: defaultOgImages,
    title: TITLE,
    description: DESCRIPTION,
    url: `${siteConfig.url}/kk`,
    type: "website",
    locale: "kk_KZ",
  },
};

const steps = [
  {
    title: "Өтінім және спецификация",
    text: "Тауарлар тізімін, жобаны немесе міндетті жібересіз. Инженер маркаларды, қималарды және көлемді нақтылайды.",
  },
  {
    title: "Есептеу және ұсыныс",
    text: "Өнімді таңдап, қоймада бар-жоғын тексереміз, бағасы мен мерзімі көрсетілген коммерциялық ұсыныс дайындаймыз.",
  },
  {
    title: "Шарт және төлем",
    text: "Шарт жасасып, ҚҚС-пен шот береміз. Тендерлік және тікелей сатып алулар бойынша жұмыс істейміз.",
  },
  {
    title: "Жөнелту және жеткізу",
    text: "Тапсырысты жинақтап, қоймадан жөнелтеміз және көлік компанияларымен Қазақстанның кез келген өңіріне жеткіземіз.",
  },
];

export default async function KazakhHomePage() {
  const [categories, productCount] = await Promise.all([
    homeService.categoryCards(),
    homeService.productCount(),
  ]);
  const [catalogStat, regionStat] = getHeroStats(productCount);
  const tiles = [...categories]
    .sort(
      (a, b) =>
        Number(isSecondaryCategory(a.slug)) - Number(isSecondaryCategory(b.slug)) ||
        b.productCount - a.productCount
    )
    .slice(0, 8)
    .map((category) => ({ ...category, title: kk[category.title] ?? category.title }));

  return (
    <>
      <section className="bg-steel-950 text-white">
        <div className="container py-10 sm:py-20">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-signal">
            Бизнеске арналған электротехника · Қазақстан
          </p>
          <h1 className="mt-4 max-w-4xl text-balance font-display text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
            Өнеркәсіп жобаларына арналған кабель және электротехника
          </h1>
          <p className="mt-4 max-w-2xl leading-relaxed text-steel-300 sm:text-lg">
            Кабель, сым, оқшаулағыш, СИП, муфта және жоғары вольтты жабдық. Коммерциялық ұсыныс
            сұраңыз — өнімді таңдап, Қазақстан бойынша жеткіземіз.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <QuoteDialog size="lg" />
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-steel-600 bg-transparent text-white hover:bg-steel-800 hover:text-white"
            >
              <Link href="/catalog">Каталогқа өту</Link>
            </Button>
          </div>
          <p className="mt-6 text-sm text-steel-400">
            Каталогта {catalogStat.value} тауар · Қазақстанның {regionStat.value} өңіріне жеткізу
          </p>
        </div>
      </section>

      {tiles.length > 0 && (
        <section className="border-b border-border bg-background py-12 sm:py-16">
          <div className="container">
            <SectionHeading
              eyebrow="Каталог"
              title="Өнім бөлімдері"
              description="Каталогтағы тауар атаулары мен сипаттамалары орыс тілінде берілген."
            />
            <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-5 lg:grid-cols-4">
              {tiles.map((category, i) => (
                <CategoryPhotoTile
                  key={category.slug}
                  category={category}
                  priority={i < 2}
                  countLabel="тауар"
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="bg-secondary/20 py-12 sm:py-16">
        <div className="container">
          <SectionHeading title="Сатып алушыға пайдалы беттер" />
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {kkMainPages.map((page) => (
              <li key={page.path}>
                <Link
                  href={kkPath(page.path)}
                  className="block h-full rounded-xl border border-border bg-card p-5 hover:border-signal/60"
                >
                  <span className="font-semibold text-primary">{page.name}</span>
                  <span className="mt-2 block text-sm leading-relaxed text-steel-700">
                    {page.intro}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href={kkPath("/produkciya")}
            className="mt-6 inline-block py-1.5 font-medium text-signal-700 hover:underline"
          >
            Барлық өнім топтары қазақ тілінде →
          </Link>
        </div>
      </section>

      <section className="border-y border-border bg-background py-12 sm:py-16">
        <div className="container">
          <SectionHeading title="Қалай жұмыс істейміз" />
          <ol className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <li key={step.title}>
                <span className="font-mono text-sm font-semibold text-signal-700">{i + 1}</span>
                <h3 className="mt-1 font-semibold text-primary">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-steel-700">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="quote" className="bg-secondary/20 py-12 sm:py-16">
        <div className="container grid gap-8 lg:grid-cols-2">
          <SectionHeading
            title="Коммерциялық ұсыныс алу"
            description="Спецификацияны жіберіңіз немесе міндетті сипаттаңыз — инженер өнімді таңдап, қоймада бар-жоғын тексереді және бағасы мен жеткізу мерзімі көрсетілген ұсыныс дайындайды."
          />
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <QuoteForm />
          </div>
        </div>
      </section>
    </>
  );
}
