import "server-only";

import { put } from "@vercel/blob";

import { BLOB_READ_WRITE_TOKEN, blobHost } from "@/lib/blob";
import { logger } from "@/lib/logger";
import { checkUpload, formatFileSize, type UploadKind } from "@/lib/uploads";
import { fail, ok, type ActionResult } from "@/server/actions/action-result";

export type UploadFolder =
  | "quote-attachments"
  | "data-center-specs"
  | "product-documents"
  | "product-images"
  | "order-documents";

export interface StoredFile {
  url: string;
  title: string;
  size: string;
}

/**
 * The one way a user-supplied file gets into storage: checks size and real
 * content, cleans the name, stores it under a random path with the type we
 * detected (never the one the sender claimed).
 */
export async function storeUpload(
  formData: FormData,
  folder: UploadFolder,
  allowed: readonly UploadKind[]
): Promise<ActionResult<StoredFile>> {
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("Файл не выбран");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const checked = checkUpload(bytes, file.name, allowed);
  if ("error" in checked) return fail(checked.error);

  try {
    const blob = await put(
      `${folder}/${crypto.randomUUID()}-${checked.safeName}`,
      Buffer.from(bytes),
      { access: "public", contentType: checked.mime, token: BLOB_READ_WRITE_TOKEN }
    );
    return ok({ url: blob.url, title: checked.title, size: formatFileSize(bytes.length) });
  } catch (e) {
    logger.error("upload.failed", { folder, error: String(e) });
    return fail("Не удалось загрузить файл. Попробуйте позже.");
  }
}

/**
 * Public forms send back the URL they got from storeUpload(). Anyone can call
 * the action directly, so check it really is a file from our own storage —
 * otherwise staff would be clicking a stranger's link.
 */
export function isOwnUpload(url: string, folder: UploadFolder): boolean {
  try {
    const u = new URL(url);
    return (
      u.protocol === "https:" &&
      u.host === blobHost(BLOB_READ_WRITE_TOKEN) &&
      u.pathname.startsWith(`/${folder}/`)
    );
  } catch {
    return false;
  }
}
