/**
 * Products whose photo in the database shows a different cable: the number
 * of cores on the picture plainly differs from the title (a 5-core cable on
 * "ВВГ нг 3×2,5" and on every single-core "ВВГнг 1×…", a 2-core one on
 * "КГ 5×16"…). Checked by eye on 23.12.2026 over every published cable with
 * a size in its title. Until a correct photo is uploaded in the admin, these
 * show the neutral category icon: no own photo, no "Фото для примера", not
 * in the image sitemap, and never lent to other products as an example.
 * Remove a SKU from here once its photo has been replaced.
 */
export const WRONG_PHOTO_SKUS = new Set<string>([
  "1146", // Кабель медный КГ 5х16 — на фото 2 жилы
  "1149", // ВВГнг(А) 1×70 — на фото 5 жил
  "1151", // ВВГ нг 3×1,5 — 5 жил
  "1592", // ВВГнг(А) 1×120 — 5 жил
  "2255", // КВВГЭнг(А) 4×2,5 — многожильный контрольный (~10 жил)
  "2275", // ВВГнг(А) 1×95 — 5 жил
  "2276", // ВВГнг(А) 1×50 — 5 жил
  "2277", // ВВГнг(А) 1×150 — 5 жил
  "2282", // ВВГнг 1×35 — 5 жил
  "2283", // ВВГ нг(А)-LSL 3×1,5 — 5 жил
  "2284", // ВВГ нг 3×2,5 — 5 жил
  "2290", // АВБбШв 5×4 — 4 жилы
  "2293", // КГ-ХА 3×2,5 — 2 жилы
  "2295", // ВВГнг(В)-FRLS 1×35 — 5 жил
  "2296", // ВВГнг(А)-LS 3×4 — 5 жил
  "2298", // АВБбШВ 3×16 — 4 жилы
  "2304", // ВбБШвнг-LS 3×2,5 — 4–5 жил
  "2311", // КГВг ВГэ 7×1 — 2 жилы
  "2315", // КВВГ 4×1,5 — многожильный (~10 жил)
  "2316", // КВБбШвнг(А)-LS 4×4 — многожильный
  "2709", // контрольный бронированный 5×1,5 — многожильный (~14 жил)
  "ALG-1273", // ВВГнг-LS 2×1,5 — 3 жилы
  "ALG-1274", // ВВГнг 4×1,5 — 5 жил
  "ALG-1315", // АППВ 2×4 — 3 жилы
  "ALG-1322", // АВВГ 3×16+1×10 — 3 жилы
]);
