"use client";

import * as React from "react";
import Image from "next/image";

import { cn } from "@/lib/utils";
import { resolveCategoryIcon } from "@/lib/category-icons";
import { isPreOptimizedImage } from "@/lib/images";

/**
 * Product visual. Renders the product's photo when available; falls back to
 * a neutral "Фото по запросу" plate with the category icon when there is no
 * photo or it fails to load — never a borrowed or broken picture.
 */
export function ProductThumbnail({
  categorySlug,
  imageUrl,
  alt,
  className,
  size = "grid",
  priority = false,
  isExample = false,
}: {
  categorySlug: string;
  imageUrl?: string | null;
  alt?: string;
  className?: string;
  size?: "grid" | "sm";
  /** Mark true only for the single largest above-the-fold image per page (LCP). */
  priority?: boolean;
  /** The photo is a same-type product's, not this one's — labelled "Фото для примера". */
  isExample?: boolean;
}) {
  // Remember which URL failed, so a new photo in the same slot gets its own try.
  const [failedUrl, setFailedUrl] = React.useState<string | null>(null);

  if (imageUrl && imageUrl !== failedUrl) {
    return (
      <div className={cn("relative overflow-hidden bg-white", className)}>
        <Image
          src={imageUrl}
          alt={alt ?? ""}
          fill
          className="object-contain p-2"
          sizes="(max-width: 768px) 50vw, 300px"
          priority={priority}
          fetchPriority={priority ? "high" : undefined}
          onError={() => setFailedUrl(imageUrl)}
          unoptimized={isPreOptimizedImage(imageUrl)}
        />
        {isExample && (
          <span className="absolute bottom-1.5 left-1.5 rounded bg-steel-950/75 px-1.5 py-0.5 text-[10px] font-medium leading-tight text-white">
            Фото для примера
          </span>
        )}
      </div>
    );
  }

  const Icon = resolveCategoryIcon(null, categorySlug);
  return (
    <div
      className={cn(
        "relative flex flex-col items-center justify-center gap-1.5 overflow-hidden bg-steel-950",
        className
      )}
    >
      <div className="conductor-grid absolute inset-0 opacity-30" aria-hidden />
      <div
        className="absolute -right-8 -top-8 size-24 rounded-full bg-signal/15 blur-2xl"
        aria-hidden
      />
      <Icon
        className={cn("relative text-signal", size === "grid" ? "size-10" : "size-8")}
        strokeWidth={1.5}
        aria-hidden
      />
      {size === "grid" && (
        <span className="relative px-1 text-center text-[11px] font-medium leading-tight text-steel-300">
          Фото по запросу
        </span>
      )}
    </div>
  );
}
