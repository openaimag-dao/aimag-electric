/**
 * Chosen tile photos for catalog sections whose most popular product photo
 * doesn't represent the section well (a drawing, a cluttered shot with a
 * watermark) — our own copies in Blob storage, checked by eye. A photo set
 * in the admin (Category.image) still wins; if it fails to load, this one
 * is tried next, then the most popular product's photo.
 */
const BLOB = "https://tz453cekiz72u5cr.public.blob.vercel-storage.com/product-images";

export const categoryPhotos: Record<string, string> = {
  kip: `${BLOB}/migrated/09250a74463a43a5b966.webp`,
  "opory-vl": `${BLOB}/fixed/3a00ea258dda3fa5036e.webp`,
  "shiny-metall": `${BLOB}/migrated/a9119267b08beea4f991.webp`,
  kommutatsiya: `${BLOB}/migrated/b1e5e16656cddc8c269f.webp`,
};
