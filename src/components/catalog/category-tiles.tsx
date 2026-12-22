import Link from "next/link";

import { CategoryPhoto } from "@/components/catalog/category-photo";
import { categoryPhotos } from "@/config/category-photos";
import type { CategoryCardDTO } from "@/server/dto";

/**
 * "Разделы каталога": a photo tile per category with its product count, shown
 * on the plain /catalog page (no search, no filters) so the buyer first picks
 * a section, the way the header menu lists them.
 */
export function CategoryTiles({ categories }: { categories: CategoryCardDTO[] }) {
  if (categories.length === 0) return null;
  return (
    <section aria-labelledby="catalog-sections-heading" className="mb-10">
      <h2
        id="catalog-sections-heading"
        className="font-display text-lg font-semibold text-primary sm:text-xl"
      >
        Разделы каталога
      </h2>
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {categories.map((category, i) => (
          <li key={category.slug}>
            <CategoryPhotoTile category={category} priority={i < 4} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One section tile: photo, product count, title — links to the section. */
export function CategoryPhotoTile({
  category,
  priority = false,
  countLabel = "поз.",
}: {
  category: CategoryCardDTO;
  priority?: boolean;
  countLabel?: string;
}) {
  return (
    <Link
      href={`/catalog?cat=${category.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-all hover:-translate-y-0.5 hover:border-signal/60 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <CategoryPhoto
        slug={category.slug}
        icon={category.icon}
        candidates={[category.ownImage, categoryPhotos[category.slug], category.productPhoto]}
        priority={priority}
      />
      <span className="flex flex-1 flex-col gap-1 border-t border-border p-3 sm:p-4">
        <span className="font-mono text-[11px] uppercase tracking-wide text-muted-foreground">
          {category.productCount} {countLabel}
        </span>
        <span className="font-display text-sm font-semibold leading-snug text-primary group-hover:text-signal-700 sm:text-base">
          {category.title}
        </span>
      </span>
    </Link>
  );
}
