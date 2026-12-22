"use client";

import * as React from "react";
import Image from "next/image";

import { resolveCategoryIcon } from "@/lib/category-icons";
import { isPreOptimizedImage } from "@/lib/images";
import { resolveCategoryIllustration } from "@/components/sections/category-illustrations";

/**
 * Category tile photo: tries each candidate in order (admin photo, chosen
 * photo, popular product photo), moving on when one fails to load; the
 * category's drawn pictogram when none works.
 */
export function CategoryPhoto({
  slug,
  icon,
  candidates,
  priority = false,
}: {
  slug: string;
  icon: string | null;
  candidates: (string | null | undefined)[];
  priority?: boolean;
}) {
  const [failed, setFailed] = React.useState<string[]>([]);
  const imageUrl = [...new Set(candidates)].find(
    (u): u is string => Boolean(u) && !failed.includes(u as string)
  );

  // An image that already failed before hydration never fires React's
  // onError — check it once mounted, so the next candidate still gets a try.
  const imgRef = React.useRef<HTMLImageElement>(null);
  React.useEffect(() => {
    const img = imgRef.current;
    if (imageUrl && img && img.complete && img.naturalWidth === 0) {
      setFailed((f) => (f.includes(imageUrl) ? f : [...f, imageUrl]));
    }
  }, [imageUrl]);

  if (imageUrl) {
    return (
      <span className="relative block aspect-[4/3] bg-white">
        <Image
          ref={imgRef}
          key={imageUrl}
          src={imageUrl}
          alt=""
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 300px"
          className="object-contain p-3 transition-transform duration-300 group-hover:scale-[1.03] sm:p-4"
          priority={priority}
          onError={() => setFailed((f) => [...f, imageUrl])}
          unoptimized={isPreOptimizedImage(imageUrl)}
        />
      </span>
    );
  }

  const Illustration = resolveCategoryIllustration(slug);
  const Icon = resolveCategoryIcon(icon, slug);
  return (
    <span className="flex aspect-[4/3] items-center justify-center bg-secondary/40 text-primary">
      <span className="inline-flex size-20 items-center justify-center rounded-full bg-signal/15 sm:size-24">
        {Illustration ? (
          <Illustration className="size-11 sm:size-12" />
        ) : (
          <Icon className="size-10 sm:size-11" strokeWidth={1.5} />
        )}
      </span>
    </span>
  );
}
