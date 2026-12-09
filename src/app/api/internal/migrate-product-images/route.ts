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

  const body = (await request.json().catch(() => ({}))) as {
    batchSize?: number;
    excludeUrls?: string[];
  };
  const batchSize = Math.min(Math.max(body.batchSize ?? 15, 1), 50);
  // Rows whose source URL keeps failing (dead link, perma-timeout, blocked) would
  // otherwise sit at the front of every call forever (ordered by id) and starve
  // every row behind them — the caller passes back what it has seen fail so this
  // call skips straight past it.
  const excludeUrls = (body.excludeUrls ?? []).slice(0, 2000);

  const rows = await prisma.productImage.findMany({
    where: {
      AND: [
        { url: { not: null } },
        { url: { not: { contains: BLOB_HOST_FRAGMENT } } },
        ...(excludeUrls.length ? [{ url: { notIn: excludeUrls } }] : []),
      ],
    },
    select: { id: true, url: true },
    orderBy: { id: "asc" },
    take: batchSize * 25,
  });

  const batchUrls = [...new Set(rows.map((r) => r.url!).filter(Boolean))].slice(0, batchSize);

  // Processed concurrently (not one-by-one): with maxDuration=60s, a sequential
  // loop over a full batch could exceed the limit and get killed mid-batch
  // (504, no progress) whenever a few sources were slow, even though each one
  // individually finishes well within the per-fetch timeout.
  const results = await Promise.all(
    batchUrls.map(async (sourceUrl) => {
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
        return { ok: true as const, url: sourceUrl };
      } catch (e) {
        logger.error("migrate_product_images.failed", { url: sourceUrl, error: String(e) });
        return { ok: false as const, url: sourceUrl, error: String(e) };
      }
    })
  );

  const uploaded = results.filter((r) => r.ok).map((r) => r.url);
  const failed = results
    .filter((r): r is { ok: false; url: string; error: string } => !r.ok)
    .map(({ url, error }) => ({ url, error }));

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
