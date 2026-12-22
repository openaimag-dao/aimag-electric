/**
 * Verified photos for products that have none in the database (their old
 * photo showed a different item and was removed). Files live in
 * public/product-photos/ and are checked by eye: the exact model, no other
 * shop's watermark. Used only while the product has no photo of its own —
 * a photo uploaded in the admin always wins. Keyed by article (SKU).
 */
export const productPhotoOverrides: Record<string, string[]> = {
  // Клемма WAGO 282-821: фото с маркировкой «WAGO 282», вторым — чертёж производителя с размерами.
  "2762": ["/product-photos/wago-282-821-photo.webp", "/product-photos/wago-282-821.webp"],
  // Расцепитель GE Tele L (к автомату TELE-2) — фото производителя.
  "1478": ["/product-photos/tele-l2.webp"],
  // Устройство индикации и регистрации УИР-12 — фото производителя.
  "ALG-0156": ["/product-photos/uir-12.webp"],
};
