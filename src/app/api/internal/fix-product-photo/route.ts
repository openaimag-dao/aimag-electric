import { createHash, timingSafeEqual } from "node:crypto";

import { revalidateTag } from "next/cache";
import { put } from "@vercel/blob";
import sharp from "sharp";

import { audit } from "@/server/audit";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { BLOB_READ_WRITE_TOKEN } from "@/lib/blob";
import { CACHE_TAGS } from "@/lib/cache-tags";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_SOURCE_BYTES = 20 * 1024 * 1024;

/** Compares digests in constant time, so the answer's timing reveals nothing. */
function secretMatches(given: string | null, secret: string | undefined): boolean {
  if (!secret || !given) return false;
  const digest = (v: string) => createHash("sha256").update(v).digest();
  return timingSafeEqual(digest(given), digest(secret));
}

/** Public web addresses only — not this server's own network. */
function assertPublicUrl(raw: string): void {
  const { protocol, hostname } = new URL(raw);
  const isIp = /^[\d.]+$/.test(hostname) || hostname.startsWith("[");
  if (!/^https?:$/.test(protocol) || isIp || !hostname.includes(".")) {
    throw new Error("sourceUrl must be a public http(s) address");
  }
}

/**
 * One-time data-quality fix: many products in the original catalog import
 * share a single "representative" photo across dozens of unrelated
 * brands/models (e.g. one generic breaker photo used for 68 different
 * circuit-breaker SKUs). This route lets a verified, correct photo be set
 * for one specific product's image row — identified by its ProductImage id,
 * never by matching the old (shared) URL, so fixing one product never
 * touches the others that happened to share the same placeholder.
 *
 * Protected by a shared secret (not staff auth), same pattern as the
 * now-removed /api/internal/migrate-product-images. Remove once the photo
 * clean-up pass is done.
 *
 * Each item targets an existing image row by `productImageId` (updates it in
 * place), or — for the ~50 products that have no ProductImage row at all —
 * a bare `productId` (creates a new row for that product instead).
 *
 * `cropTopPx`/`cropBottomPx` (optional) remove a fixed band off the top
 * and/or bottom of the source image before resizing — used to strip a
 * supplier-site logo/watermark banner that sits above or below the actual
 * product photo/diagram, without re-sourcing the image entirely.
 */
export async function POST(request: Request) {
  if (!secretMatches(request.headers.get("x-fix-secret"), process.env.IMAGE_FIX_SECRET)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    items?: {
      productImageId?: string;
      productId?: string;
      sourceUrl: string;
      cropTopPx?: number;
      cropBottomPx?: number;
    }[];
  };
  const items = (body.items ?? []).slice(0, 20);
  if (items.length === 0) {
    return Response.json({ error: "no items" }, { status: 400 });
  }

  const results = await Promise.all(
    items.map(async ({ productImageId, productId, sourceUrl, cropTopPx, cropBottomPx }) => {
      const label = productImageId ?? productId ?? "unknown";
      try {
        if (!productImageId && !productId) throw new Error("missing productImageId/productId");
        if (productImageId) {
          const existing = await prisma.productImage.findUnique({ where: { id: productImageId } });
          if (!existing) throw new Error("productImage not found");
        } else if (productId) {
          const product = await prisma.product.findUnique({ where: { id: productId } });
          if (!product) throw new Error("product not found");
        }

        assertPublicUrl(sourceUrl);
        const res = await fetch(sourceUrl, {
          signal: AbortSignal.timeout(15000),
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
          },
        });
        if (!res.ok) throw new Error(`source responded ${res.status}`);
        if (Number(res.headers.get("content-length") ?? 0) > MAX_SOURCE_BYTES) {
          throw new Error("source file is too large");
        }
        const original = Buffer.from(await res.arrayBuffer());

        let pipeline = sharp(original);
        const top = cropTopPx ?? 0;
        const bottom = cropBottomPx ?? 0;
        if (top > 0 || bottom > 0) {
          const meta = await sharp(original).metadata();
          const w = meta.width ?? 0;
          const h = meta.height ?? 0;
          if (w > 0 && h > top + bottom) {
            pipeline = sharp(original).extract({
              left: 0,
              top,
              width: w,
              height: h - top - bottom,
            });
          }
        }

        const webp = await pipeline
          .resize({ width: 1200, withoutEnlargement: true })
          .webp({ quality: 75 })
          .toBuffer();

        const hash = createHash("sha1").update(label).digest("hex").slice(0, 20);
        const blob = await put(`product-images/fixed/${hash}.webp`, webp, {
          access: "public",
          contentType: "image/webp",
          allowOverwrite: true,
          token: BLOB_READ_WRITE_TOKEN,
        });

        if (productImageId) {
          await prisma.productImage.update({
            where: { id: productImageId },
            data: { url: blob.url },
          });
        } else if (productId) {
          await prisma.productImage.create({
            data: { productId, url: blob.url, order: 0 },
          });
        }
        await audit({
          action: "UPDATE",
          entity: "ProductImage",
          entityId: label,
          summary: `Фото товара заменено служебным скриптом (${label})`,
          meta: { sourceUrl, result: "ok" },
          actor: null,
        });
        return { ok: true as const, id: label };
      } catch (e) {
        logger.error("fix_product_photo.failed", {
          productImageId,
          productId,
          sourceUrl,
          error: String(e),
        });
        return { ok: false as const, id: label, error: String(e) };
      }
    })
  );

  const fixed = results.filter((r) => r.ok).map((r) => r.id);
  if (fixed.length) revalidateTag(CACHE_TAGS.products);
  const failed = results
    .filter((r): r is { ok: false; id: string; error: string } => !r.ok)
    .map(({ id, error }) => ({ id, error }));

  return Response.json({ fixed: fixed.length, failed });
}
