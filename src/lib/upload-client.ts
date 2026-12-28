import { FILE_TOO_BIG, MAX_UPLOAD_SIZE } from "@/lib/uploads";
import type { ActionResult } from "@/server/actions/action-result";

/**
 * Sends one file to an upload Server Action. An oversized body never reaches
 * the action — the platform cuts it off and the call throws — so the size is
 * checked here first, and a thrown error becomes a normal failed result
 * instead of a form stuck on "uploading".
 */
export async function uploadFile<T>(
  action: (formData: FormData) => Promise<ActionResult<T>>,
  file: File
): Promise<ActionResult<T>> {
  if (file.size > MAX_UPLOAD_SIZE) return { ok: false, error: FILE_TOO_BIG };
  const formData = new FormData();
  formData.set("file", file);
  try {
    return await action(formData);
  } catch {
    return { ok: false, error: "Не удалось загрузить файл. Попробуйте позже." };
  }
}
