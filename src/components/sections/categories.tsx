import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { SectionHeading } from "@/components/common/section-heading";
import { Button } from "@/components/ui/button";
import { isSecondaryCategory } from "@/config/category-filters";
import { CategoryPhotoTile } from "@/components/catalog/category-tiles";
import type { CategoryCardDTO } from "@/server/dto";

/** How many category tiles to show on the homepage — a clean 4×2 grid. */
const TILE_COUNT = 8;

/**
 * Homepage category grid: a photo tile per category (same tile as the
 * catalog's "Разделы каталога"). Photos come from the admin, a hand-checked
 * list (config/category-photos.ts) or the most popular product without a
 * "Нужно фото" flag — real product photos once surfaced other suppliers'
 * watermarks, so the hand-checked list overrides those; the drawn pictogram
 * remains the fallback when no photo loads. Sorted by
 * actual inventory (electrical sections before tools and fasteners) so the categories worth showing off lead — not
 * creation order. Rest of the catalog is one click away via "Весь каталог".
 */
export function Categories({ categories }: { categories: CategoryCardDTO[] }) {
  if (categories.length === 0) return null;

  const tiles = categories
    .slice()
    .sort(
      (a, b) =>
        Number(isSecondaryCategory(a.slug)) - Number(isSecondaryCategory(b.slug)) ||
        b.productCount - a.productCount
    )
    .slice(0, TILE_COUNT);

  return (
    <section
      id="categories"
      className="scroll-mt-24 border-b border-border bg-background py-12 sm:py-20 md:py-24"
    >
      <div className="container">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            eyebrow="Каталог"
            title="Направления поставок"
            description="От установочного провода до оборудования подстанций — весь ассортимент для энергетики, строительства и промышленности."
          />
          <Button asChild variant="outline">
            <Link href="/catalog">
              Весь каталог
              <ArrowUpRight />
            </Link>
          </Button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-12 sm:gap-5 lg:grid-cols-4">
          {tiles.map((category, i) => (
            <CategoryPhotoTile key={category.slug} category={category} priority={i < 2} />
          ))}
        </div>
      </div>
    </section>
  );
}
