import { extractParams, materialFromMark, parseCableMark } from "@/lib/catalog-taxonomy";

/**
 * Catalog data-quality rules. Pure: used by scripts/check-catalog.ts (CSV
 * report over the whole catalog) and by the admin product form (warning on
 * save — a warning, never a block). Each rule only states a contradiction
 * it can prove from the product's own title/fields; it never proposes a
 * value it can't justify.
 */

export interface QualityInput {
  sku: string;
  title: string;
  categorySlug: string;
  brand: string;
  material?: string | null;
  cores?: number | null;
  crossSection?: number | null;
  voltage?: number | null;
}

export interface QualityIssue {
  rule: string;
  message: string;
}

/** Marks that are by definition low-voltage (≤1 кВ) installation/power cables. */
const LOW_VOLTAGE_MARKS = /^(ВВГ|АВВГ|ПВ|АПВ|ПВС|ПУГВ|ШВВП|КГ|NYM)(-|$)/i;

const MIXED_SCRIPT = /(?=.*[А-Яа-яЁё])(?=.*[A-Za-z])/;

export const QUALITY_RULE_LABELS: Record<string, string> = {
  "mark-material": "Марка ≠ материал жилы",
  "sip-copper": "СИП с медной жилой",
  "sip-section": "СИП: невозможное сечение",
  "lv-mark-voltage": "Марка до 1 кВ с напряжением > 1 кВ",
  "title-cores": "Число жил в названии ≠ полю",
  "title-section": "Сечение в названии ≠ полю",
  "brand-unknown": "Бренд не из справочника",
  "brand-mixed-script": "Бренд: смешаны кириллица и латиница",
  "brand-origin": "Бренд: страна происхождения",
  photo: "Нужно фото",
  manual: "Ручная проверка",
};

export function checkProduct(p: QualityInput, brandDirectory?: Set<string>): QualityIssue[] {
  const issues: QualityIssue[] = [];
  const isCable = /^(кабель|провод)\s/i.test(p.title.trim()) || p.categorySlug === "kabel-provod";
  const mark = isCable ? parseCableMark(p.title.trim()) : null;

  if (mark && p.material) {
    const expected = materialFromMark(mark.mark);
    if (/^СИП/i.test(mark.mark) && /медь/i.test(p.material)) {
      issues.push({
        rule: "sip-copper",
        message: `СИП выпускается с алюминиевыми жилами, а в карточке материал «${p.material}» — проверить материал и марку`,
      });
    } else if (
      expected &&
      expected !== "Сталеалюминий" &&
      expected.toLowerCase() !== p.material.toLowerCase()
    ) {
      issues.push({
        rule: "mark-material",
        message: `Марка ${mark.mark} подразумевает «${expected}», а в карточке «${p.material}»`,
      });
    }
  }
  if (mark && /^СИП/i.test(mark.mark) && p.crossSection != null && p.crossSection < 16) {
    issues.push({
      rule: "sip-section",
      message: `Сечение ${p.crossSection} мм² для СИП не выпускается (минимум 16 мм²) — проверить по документам`,
    });
  }
  if (mark && LOW_VOLTAGE_MARKS.test(mark.mark) && p.voltage != null && p.voltage > 1) {
    issues.push({
      rule: "lv-mark-voltage",
      message: `${mark.mark} — кабель/провод до 1 кВ, а в карточке напряжение ${p.voltage} кВ`,
    });
  }
  if (isCable) {
    // Read by the same rules that fill the fields: «3х35+1х16» has four cores,
    // and the size of a cable duct is not a cross-section.
    const named = extractParams(p.title, p.categorySlug);
    if (p.cores != null && named.cores != null && p.cores !== named.cores) {
      issues.push({
        rule: "title-cores",
        message: `В названии ${named.cores} жил, в поле «Количество жил» — ${p.cores}`,
      });
    }
    if (
      p.crossSection != null &&
      named.crossSection != null &&
      Math.abs(p.crossSection - named.crossSection) > 1e-6
    ) {
      issues.push({
        rule: "title-section",
        message: `В названии ${named.crossSection} мм², в поле «Сечение» — ${p.crossSection}`,
      });
    }
  }
  if (p.brand && MIXED_SCRIPT.test(p.brand)) {
    issues.push({
      rule: "brand-mixed-script",
      message: `В названии бренда «${p.brand}» смешаны кириллица и латиница — вероятно, опечатка`,
    });
  }
  if (brandDirectory && p.brand && p.brand !== "Без бренда" && !brandDirectory.has(p.brand)) {
    issues.push({
      rule: "brand-unknown",
      message: `Бренд «${p.brand}» отсутствует в справочнике брендов`,
    });
  }
  return issues;
}

/** Brand reference-book checks (name and origin), independent of products. */
export function checkBrand(b: { name: string; origin: string | null }): QualityIssue[] {
  const issues: QualityIssue[] = [];
  if (MIXED_SCRIPT.test(b.name)) {
    issues.push({
      rule: "brand-mixed-script",
      message: `«${b.name}»: смешаны кириллица и латиница (${[...b.name]
        .map((c) => (/[А-Яа-яЁё]/.test(c) ? `${c}=кир` : /[A-Za-z]/.test(c) ? `${c}=лат` : c))
        .join(" ")}) — выбрать одно написание`,
    });
  }
  if (/^(EKF|IEK)$/i.test(b.name) && /москва/i.test(b.origin ?? "")) {
    issues.push({
      rule: "brand-origin",
      message: `${b.name}: «${b.origin}» — это адрес владельца бренда, а не страна производства; уточнить и указать страну производства`,
    });
  }
  return issues;
}
