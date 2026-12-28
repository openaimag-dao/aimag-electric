"use server";

import { revalidatePath, revalidateTag } from "next/cache";

import { documentAdminRepository } from "@/server/repositories/admin";
import { documentFormSchema } from "@/lib/validations/admin";
import { ok, fail, validate, prismaError, type ActionResult } from "@/server/actions/action-result";
import { requireStaff } from "@/lib/security/rbac";
import { audit } from "@/server/audit";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { storeUpload, type StoredFile } from "@/server/services/upload-service";

function revalidate() {
  revalidatePath("/admin/documents");
  revalidatePath("/catalog");
  revalidateTag(CACHE_TAGS.products);
}

/** Uploads a real document file to Vercel Blob and returns its URL + human-readable size — the form still submits through createDocument/updateDocument, same as the URL-paste flow. */
export async function uploadDocumentFile(formData: FormData): Promise<ActionResult<StoredFile>> {
  await requireStaff();
  return storeUpload(formData, "product-documents", ["document"]);
}

export async function createDocument(input: unknown): Promise<ActionResult> {
  await requireStaff();
  const v = validate(documentFormSchema, input);
  if (!v.success) return v.result;
  try {
    const document = await documentAdminRepository.create({
      title: v.data.title,
      kind: v.data.kind,
      url: v.data.url,
      size: v.data.size || null,
      order: v.data.order,
      product: { connect: { id: v.data.productId } },
    });
    await audit({
      action: "CREATE",
      entity: "ProductDocument",
      entityId: document.id,
      summary: `Документ добавлен: ${v.data.title}`,
      meta: { productId: v.data.productId },
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}

export async function updateDocument(id: string, input: unknown): Promise<ActionResult> {
  await requireStaff();
  const v = validate(documentFormSchema, input);
  if (!v.success) return v.result;
  try {
    await documentAdminRepository.update(id, {
      title: v.data.title,
      kind: v.data.kind,
      url: v.data.url,
      size: v.data.size || null,
      order: v.data.order,
      product: { connect: { id: v.data.productId } },
    });
    await audit({
      action: "UPDATE",
      entity: "ProductDocument",
      entityId: id,
      summary: `Документ изменён: ${v.data.title}`,
      meta: { productId: v.data.productId },
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}

export async function deleteDocument(id: string): Promise<ActionResult> {
  await requireStaff();
  try {
    await documentAdminRepository.remove(id);
    await audit({
      action: "DELETE",
      entity: "ProductDocument",
      entityId: id,
      summary: `Документ удалён (${id})`,
    });
    revalidate();
    return ok();
  } catch (e) {
    return fail(prismaError(e));
  }
}
