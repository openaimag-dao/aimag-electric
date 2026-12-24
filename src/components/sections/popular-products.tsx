"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { SectionHeading } from "@/components/common/section-heading";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ProductCard } from "@/components/catalog/product-card";
import { cn } from "@/lib/utils";
import type { CatalogProductDTO } from "@/server/dto";

const ALL = "Все";
const PHONE_COUNT = 4;

export function PopularProducts({ products }: { products: CatalogProductDTO[] }) {
  const categories = React.useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category)));
    return [ALL, ...unique];
  }, []);

  return (
    <section className="border-b border-border bg-secondary/30 py-12 sm:py-20 md:py-24">
      <div className="container">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            eyebrow="Витрина"
            title="Популярные позиции"
            description="Выберите нужную позицию и добавьте её в запрос КП."
          />
          <Button asChild variant="outline">
            <Link href="/catalog">
              Смотреть всё
              <ArrowUpRight />
            </Link>
          </Button>
        </div>

        <Tabs defaultValue={ALL} className="mt-6 sm:mt-10">
          {/* Phones: one scrollable row instead of a 7-line stack above the products. */}
          <TabsList className="max-sm:-mx-6 max-sm:flex max-sm:w-[calc(100%+3rem)] max-sm:flex-nowrap max-sm:justify-start max-sm:overflow-x-auto max-sm:rounded-none max-sm:border-x-0 max-sm:px-6">
            {categories.map((category) => (
              <TabsTrigger key={category} value={category} className="shrink-0 max-sm:min-h-11">
                {category}
              </TabsTrigger>
            ))}
          </TabsList>

          {categories.map((category) => {
            const items =
              category === ALL ? products : products.filter((p) => p.category === category);
            return (
              <TabsContent key={category} value={category}>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
                  {items.map((product, i) => (
                    // Phones show the first four; the rest is one tap away via "Смотреть всё".
                    <div
                      key={product.slug}
                      className={cn("grid", i >= PHONE_COUNT && "hidden sm:grid")}
                    >
                      <ProductCard product={product} />
                    </div>
                  ))}
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      </div>
    </section>
  );
}
