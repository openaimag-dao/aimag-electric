import { foldedPattern, foldName } from "@/lib/fold-name";

/**
 * Some catalog names are a bare designation («AM 75-A 20/5»): in search results
 * nobody can tell what the product is. Only families whose purpose is certain
 * are listed; anything else keeps its name.
 */
const KINDS: [category: string, match: RegExp, kind: string][] = [
  ["kip", foldedPattern("^AM 75-A"), "Амперметр"],
  ["avtomaty", foldedPattern("^ВА 98"), "Автоматический выключатель"],
  ["kommutatsiya", foldedPattern("^CJX2-"), "Контактор"],
  ["kommutatsiya", foldedPattern("^(HD11-|BP32)"), "Рубильник"],
  ["kommutatsiya", foldedPattern("^[PР]В[З3]-"), "Разъединитель"],
  ["zashchita", foldedPattern("^ПТ-1,\\d-"), "Предохранитель"],
  ["vysokovoltnoe", foldedPattern("^ВНА"), "Выключатель нагрузки"],
  ["transformatory", foldedPattern("^ТОЛ-"), "Трансформатор тока"],
  ["kabel-provod", foldedPattern("^(F/)?UTP "), "Кабель витая пара"],
];

/** «AM 75-A 20/5» → «Амперметр AM 75-A 20/5»; names that already say what it is stay as they are. */
export function titleWithKind(title: string, categorySlug: string): string {
  const name = foldName(title);
  const kind = KINDS.find(([category, match]) => category === categorySlug && match.test(name));
  return kind ? `${kind[2]} ${title}` : title;
}
