import { createHash } from "node:crypto";

import { put } from "@vercel/blob";
import sharp from "sharp";

import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { BLOB_READ_WRITE_TOKEN } from "@/lib/blob";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Already-migrated rows point here — see BLOB_HOST_FRAGMENT below. */
const BLOB_HOST_FRAGMENT = ".blob.vercel-storage.com";

/**
 * One-time migration: re-hosts hotlinked product photos (originally pulled
 * from ~150 third-party supplier sites) onto our own Vercel Blob storage,
 * pre-resized and converted to webp. Fixes two issues at once: (1) photos
 * breaking whenever a third-party site goes down, blocks hotlinking, or
 * deletes the file, and (2) the free-tier Next.js Image Optimization quota
 * getting exhausted — these migrated photos are served unoptimized (see
 * ProductThumbnail), since they're already the right size/format, so they
 * never consume that quota again.
 *
 * Protected by a shared secret (not staff auth) so it can be driven directly
 * via curl in batches. Remove this route once the backlog is fully migrated.
 */
export async function POST(request: Request) {
  const secret = process.env.IMAGE_MIGRATION_SECRET;
  if (!secret || request.headers.get("x-migration-secret") !== secret) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { batchSize?: number };
  const batchSize = Math.min(Math.max(body.batchSize ?? 15, 1), 50);

  const rows = await prisma.productImage.findMany({
    where: { AND: [{ url: { not: null } }, { url: { not: { contains: BLOB_HOST_FRAGMENT } } }] },
    select: { id: true, url: true },
    orderBy: { id: "asc" },
  });

  const batchUrls = [...new Set(rows.map((r) => r.url!).filter(Boolean))].slice(0, batchSize);

  const uploaded: string[] = [];
  const failed: { url: string; error: string }[] = [];

  for (const sourceUrl of batchUrls) {
    try {
      const res = await fetch(sourceUrl, {
        signal: AbortSignal.timeout(15000),
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
        },
      });
      if (!res.ok) throw new Error(`source responded ${res.status}`);
      const original = Buffer.from(await res.arrayBuffer());

      const webp = await sharp(original)
        .resize({ width: 1200, withoutEnlargement: true })
        .webp({ quality: 75 })
        .toBuffer();

      const hash = createHash("sha1").update(sourceUrl).digest("hex").slice(0, 20);
      const blob = await put(`product-images/migrated/${hash}.webp`, webp, {
        access: "public",
        contentType: "image/webp",
        allowOverwrite: true,
        token: BLOB_READ_WRITE_TOKEN,
      });

      await prisma.productImage.updateMany({
        where: { url: sourceUrl },
        data: { url: blob.url },
      });
      uploaded.push(sourceUrl);
    } catch (e) {
      failed.push({ url: sourceUrl, error: String(e) });
      logger.error("migrate_product_images.failed", { url: sourceUrl, error: String(e) });
    }
  }

  const remainingRows = await prisma.productImage.count({
    where: { AND: [{ url: { not: null } }, { url: { not: { contains: BLOB_HOST_FRAGMENT } } }] },
  });

  return Response.json({
    batchUrlsConsidered: batchUrls.length,
    uploaded: uploaded.length,
    failed,
    remainingRows,
  });
}
