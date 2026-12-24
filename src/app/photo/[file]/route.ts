import { NextResponse } from "next/server";

import { toMarketplaceJpeg } from "@/lib/marketplace-photo";
import { productImageUrls } from "@/lib/product-jsonld";
import { productService } from "@/server/services";

export const dynamic = "force-dynamic";

const DAY = 86_400;

/**
 * Main photo of a product as JPEG: /photo/<product slug>.jpg. The catalog keeps
 * photos in WebP, which marketplaces such as Satu.kz refuse to import.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const slug = /^(.+)\.jpg$/.exec((await params).file)?.[1];
  const product = slug ? await productService.getBySlug(slug) : null;
  // An example photo shows another product — never pass it off as this one.
  const source = product && !product.imageIsExample ? productImageUrls(product.images)[0] : null;
  if (!source) return new NextResponse("Not found", { status: 404 });

  const response = await fetch(source, { signal: AbortSignal.timeout(15_000) }).catch(() => null);
  if (!response?.ok) return new NextResponse("Photo unavailable", { status: 502 });

  const jpeg = await toMarketplaceJpeg(Buffer.from(await response.arrayBuffer()));

  return new NextResponse(new Uint8Array(jpeg), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": `public, max-age=${DAY}, s-maxage=${30 * DAY}`,
      // The WebP on the product page is the one to show in image search.
      "X-Robots-Tag": "noindex",
    },
  });
}
