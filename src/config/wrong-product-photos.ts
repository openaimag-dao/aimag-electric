/**
 * Products whose photo in the database shows a different item. Cables: the number
 * of cores on the picture plainly differs from the title (a 5-core cable on
 * "ВВГ нг 3×2,5" and on every single-core "ВВГнг 1×…", a 2-core one on
 * "КГ 5×16"…). Checked by eye on 23.12.2026 over every published cable with
 * a size in its title. Until a correct photo is uploaded in the admin, these
 * show a photo of another cable with the right core count, labelled «Фото
 * для примера» (WRONG_PHOTO_EXAMPLES below), or the neutral category icon
 * when there is none; never in the image sitemap, never lent to other
 * products as an example. Breakers: the number of poles on the picture
 * differs from the title (checked 24.12.2026). Cable channels: a perforated
 * wiring duct on smooth trunking with a lid (checked 24.12.2026).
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
  // Автоматы: число полюсов на фото не то (проверено 24.12.2026 по всем
  // модульным автоматам, УЗО и дифавтоматам с фото).
  "1229", // ВА-47-63 1Р 2А — на фото трёхполюсный
  "1232", // ВА47-63 4Р 25А — на фото трёхполюсный
  // Кабель-каналы: гладкий короб с крышкой, а на фото перфорированный.
  "1144", // Кабельный канал DD-3 25×11
  "1748", // Кабельный канал (короб) DD-2 19×11
]);

/**
 * A photo of another catalog cable with the right number of cores, shown in
 * place of the wrong one and labelled «Фото для примера» (never the product's
 * own photo: not in JSON-LD, previews or the image sitemap). Picked by eye on
 * 23.12.2026 from the catalog's own photos.
 */
const BLOB = "https://tz453cekiz72u5cr.public.blob.vercel-storage.com/product-images/migrated";
const THREE_CORE = `${BLOB}/eac69cda3198a5d9cee4.webp`; // ВВГнг(А)-LS 3×4 (ALG-1275)
const THREE_CORE_RUBBER = `${BLOB}/66095e4f86fec5f56fbb.webp`; // КГТП-ХЛ 3×2,5 (ALG-1278)
const TWO_CORE = `${BLOB}/7e55be8e8d2a74366768.webp`; // ВВГпнг-LS 2×1,5 (ALG-1301)
const FOUR_CORE = `${BLOB}/0efc9820bf59bcf2e479.webp`; // ВВГ 4×50 (ALG-1306)
const FIVE_CORE = `${BLOB}/4d4743dc29de557a9d5b.webp`; // ВВГ 5×2,5 (ALG-1280)
const FIXED = "https://tz453cekiz72u5cr.public.blob.vercel-storage.com/product-images/fixed";
const SINGLE_CORE = "/product-photos/n2xcy-1x240.webp"; // одножильный ПвВнг(А)-LS (2308)

export const WRONG_PHOTO_EXAMPLES: Record<string, string> = {
  "2284": THREE_CORE,
  "1151": THREE_CORE,
  "2283": THREE_CORE,
  "2296": THREE_CORE,
  "2293": THREE_CORE_RUBBER,
  "ALG-1273": TWO_CORE,
  "ALG-1274": FOUR_CORE,
  "2315": FOUR_CORE,
  "2255": FOUR_CORE,
  "2316": FOUR_CORE,
  "1146": FIVE_CORE,
  "2709": FIVE_CORE,
  "1149": SINGLE_CORE,
  "1592": SINGLE_CORE,
  "2275": SINGLE_CORE,
  "2276": SINGLE_CORE,
  "2277": SINGLE_CORE,
  "2282": SINGLE_CORE,
  "2295": SINGLE_CORE,
  // Found by image search on 23.12.2026, no watermark, core count checked by eye.
  "2290": "/product-photos/avbbshv-5-core.webp", // АВБбШв 5×4 — 5 алюминиевых жил, броня
  "2298": "/product-photos/avbbshv-3-core.webp", // АВБбШВ 3×16 — 3 алюминиевые жилы, броня
  "2304": "/product-photos/vbbshv-3-core.webp", // ВбБШвнг-LS 3×2,5 — 3 медные жилы, броня
  "ALG-1315": "/product-photos/appv-2-core.webp", // АППВ 2×4 — плоский, 2 алюминиевые жилы
  "ALG-1322": "/product-photos/avvg-4-core.webp", // АВВГ 3×16+1×10 — 4 алюминиевые жилы
  // Автоматы: фото другого автомата из каталога с тем же числом полюсов.
  "1229": `${FIXED}/350a7c3b8653dc025740.webp`, // однополюсный ВА-101 C16 (1299)
  "1232": `${FIXED}/c72f215a28f2863455be.webp`, // четырёхполюсный Legrand (1887)
  // No free-to-use photo found (24.12.2026), so these are our own 3D renders:
  // the right product type and core count, no third-party rights.
  "1144": "/product-photos/kabel-kanal-gladkiy.webp", // гладкий белый кабель-канал с крышкой
  "1748": "/product-photos/kabel-kanal-gladkiy.webp",
  "2311": "/product-photos/kabel-7-zhil-ekran.webp", // КГВг ВГэ 7×1 — 7 медных жил под экраном
};
