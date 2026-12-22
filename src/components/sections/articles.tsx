import Link from "next/link";
import { ArrowUpRight, Clock } from "lucide-react";

import { SectionHeading } from "@/components/common/section-heading";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { articles } from "@/config/articles";

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const LATEST_COUNT = 6;
/** Phones show fewer; "Все статьи" leads to the rest. */
const PHONE_COUNT = 3;

/** Latest articles — positions the company as an engineering authority. */
export function Articles() {
  const latestArticles = [...articles]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, LATEST_COUNT);

  return (
    <section className="border-b border-border bg-background py-12 sm:py-20 md:py-24">
      <div className="container">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            eyebrow="Блог"
            title="Экспертиза и разборы"
            description="Практические материалы для инженеров, снабженцев и энергетиков."
          />
          <Button asChild variant="outline">
            <Link href="/blog">
              Все статьи
              <ArrowUpRight />
            </Link>
          </Button>
        </div>

        <div className="mt-6 grid gap-3 sm:mt-12 sm:gap-6 md:grid-cols-3">
          {latestArticles.map((article, i) => (
            <Link
              key={article.slug}
              href={`/blog/${article.slug}`}
              className={cn(
                "group flex-col rounded-2xl border border-border bg-card p-4 transition-all hover:-translate-y-0.5 hover:border-signal/60 hover:shadow-lg sm:p-6",
                i < PHONE_COUNT ? "flex" : "hidden md:flex"
              )}
            >
              <div className="flex items-center gap-3">
                <Badge variant="muted">{article.category}</Badge>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="size-3.5" />
                  {article.readingTime}
                </span>
              </div>
              <h3 className="mt-3 font-display text-base font-semibold leading-snug text-primary transition-colors group-hover:text-signal-700 sm:text-lg">
                {article.title}
              </h3>
              <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-muted-foreground sm:line-clamp-none">
                {article.excerpt}
              </p>
              <div className="mt-3 flex items-center justify-between border-t border-border pt-3 sm:pt-4">
                <time className="text-xs text-muted-foreground" dateTime={article.date}>
                  {formatDate(article.date)}
                </time>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-signal-700">
                  Читать
                  <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
