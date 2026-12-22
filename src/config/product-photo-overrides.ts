/**
 * Verified photos for products that have none in the database (their old
 * photo showed a different item and was removed). Files live in
 * public/product-photos/ and are checked by eye: the exact model, no other
 * shop's watermark. Used only while the product has no photo of its own —
 * a photo uploaded in the admin always wins. Keyed by article (SKU).
 */
export const productPhotoOverrides: Record<string, string[]> = {};
