/**
 * The project has two Vercel Blob stores connected: an older private one
 * (its implicit default token can't serve files publicly) and this one,
 * which every `put()` call must target explicitly via `token`.
 */
export const BLOB_READ_WRITE_TOKEN = process.env.BLOB_PUBLIC_READ_WRITE_TOKEN;
