/**
 * Product photos migrated to our own Vercel Blob storage (see
 * src/app/api/internal/migrate-product-images/route.ts) are already resized
 * and converted to webp at upload time — running them through next/image's
 * on-demand optimizer again would just burn the free-tier Image Optimization
 * quota for no benefit. Anything still hotlinked from a third-party site
 * still needs it.
 */
export function isPreOptimizedImage(url: string): boolean {
  return url.includes(".blob.vercel-storage.com");
}
