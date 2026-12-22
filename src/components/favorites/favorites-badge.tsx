"use client";

import Link from "next/link";
import { Heart } from "lucide-react";

import { useFavorites } from "@/components/favorites/favorites-provider";
import { useLocale, useT } from "@/i18n/use-t";

export function FavoritesBadge() {
  const t = useT();
  const locale = useLocale();
  const { count } = useFavorites();

  return (
    <Link
      href="/favorites"
      aria-label={locale === "kk" ? `${t("Избранное")}: ${count}` : `Избранное: ${count} товаров`}
      className="relative inline-flex size-11 items-center justify-center rounded-md text-steel-600 transition-colors hover:bg-secondary hover:text-primary xl:size-9"
    >
      <Heart className="size-5" />
      {count > 0 && (
        <span className="absolute -right-1 -top-1 inline-flex size-4 items-center justify-center rounded-full bg-signal text-[10px] font-semibold text-steel-950">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </Link>
  );
}
