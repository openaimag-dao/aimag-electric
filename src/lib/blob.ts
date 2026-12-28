/**
 * The project has two Vercel Blob stores connected: an older private one
 * (its implicit default token can't serve files publicly) and this one,
 * which every `put()` call must target explicitly via `token`.
 */
export const BLOB_READ_WRITE_TOKEN = process.env.BLOB_PUBLIC_READ_WRITE_TOKEN;

/**
 * Public host of the store a token belongs to. The store id is the fourth
 * part of "vercel_blob_rw_<storeId>_<secret>"; null when there's no token.
 */
export function blobHost(token: string | undefined): string | null {
  const storeId = token?.match(/^vercel_blob_rw_([a-z0-9]+)_/i)?.[1];
  return storeId ? `${storeId.toLowerCase()}.public.blob.vercel-storage.com` : null;
}
