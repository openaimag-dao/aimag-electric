"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  recalculateCatalogTypes,
  resolveReviewFlag,
  saveSearchSynonyms,
} from "@/server/actions/admin/search-settings-actions";
import { QUALITY_RULE_LABELS } from "@/lib/catalog-quality-rules";

interface Props {
  synonymsText: string;
  zeroResults: { id: string; query: string; page: string | null; createdAt: string }[];
  flags: {
    id: string;
    rule: string;
    message: string;
    sku: string;
    title: string;
    productId: string;
    slug: string;
  }[];
}

export function SearchSettings({ synonymsText, zeroResults, flags }: Props) {
  const [text, setText] = React.useState(synonymsText);
  const [saving, setSaving] = React.useState(false);
  const [recalc, setRecalc] = React.useState(false);
  const [openFlags, setOpenFlags] = React.useState(flags);

  async function save() {
    setSaving(true);
    const r = await saveSearchSynonyms(text);
    setSaving(false);
    if (r.ok) toast.success(`Сохранено групп: ${r.data?.groups ?? 0}. Поиск обновится сразу.`);
    else toast.error(r.error ?? "Не удалось сохранить");
  }

  async function runRecalc() {
    setRecalc(true);
    const r = await recalculateCatalogTypes();
    setRecalc(false);
    if (r.ok && r.data) {
      toast.success(
        `Готово: добавлено ${r.data.created}, изменено ${r.data.updated}. Без типа («Прочее»): ${r.data.unmatched}.`
      );
    } else toast.error(r.error ?? "Ошибка пересчёта");
  }

  async function resolve(id: string) {
    const r = await resolveReviewFlag(id);
    if (r.ok) setOpenFlags((f) => f.filter((x) => x.id !== id));
    else toast.error(r.error ?? "Ошибка");
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Синонимы поиска</CardTitle>
          <p className="text-sm text-muted-foreground">
            Одна строка — одна группа; слова и фразы через запятую. Любая фраза группы находит
            товары, названные другими (например: <code>автомат, ВА47, MCB</code>). Регистр, «ё»,
            дефисы и пробелы в марках учитываются автоматически.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={16}
            className="font-mono text-xs"
            aria-label="Синонимы поиска"
          />
          <Button onClick={save} disabled={saving}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            Сохранить синонимы
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Поиск без результатов</CardTitle>
          <p className="text-sm text-muted-foreground">
            Последние {zeroResults.length} запросов, по которым каталог ничего не нашёл — подсказка,
            какие синонимы добавить или какие товары завести.
          </p>
        </CardHeader>
        <CardContent>
          {zeroResults.length === 0 ? (
            <p className="text-sm text-muted-foreground">Пока нет таких запросов.</p>
          ) : (
            <div className="max-h-[28rem] overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-card text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="py-1.5 pr-2 font-medium">Запрос</th>
                    <th className="py-1.5 pr-2 font-medium">Дата</th>
                    <th className="py-1.5 font-medium">Страница</th>
                  </tr>
                </thead>
                <tbody>
                  {zeroResults.map((z) => (
                    <tr key={z.id} className="border-t border-border">
                      <td className="py-1.5 pr-2 font-medium text-primary">
                        <Link href={`/catalog?q=${encodeURIComponent(z.query)}`} target="_blank">
                          {z.query}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap py-1.5 pr-2 text-muted-foreground">
                        {new Date(z.createdAt).toLocaleString("ru-RU", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })}
                      </td>
                      <td className="max-w-[12rem] truncate py-1.5 text-muted-foreground">
                        {z.page ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Тип товара и параметры фильтров</CardTitle>
          <p className="text-sm text-muted-foreground">
            Заполняет «Тип» и параметры из названий (ток, полюса, характеристика, марка, жилы ×
            сечение, мощность…) для новых и изменённых товаров. Значения, исправленные вручную, не
            перезаписываются. Запускайте после импорта из 1С.
          </p>
        </CardHeader>
        <CardContent>
          <Button onClick={runRecalc} disabled={recalc} variant="outline">
            {recalc && <Loader2 className="size-4 animate-spin" />}
            Пересчитать типы и параметры
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Товары на проверке ({openFlags.length})</CardTitle>
          <p className="text-sm text-muted-foreground">
            Противоречия в данных, найденные проверкой каталога (
            <code>npx tsx scripts/check-catalog.ts --flag</code>) и ручные пометки. Исправьте
            карточку и отметьте «Проверено».
          </p>
        </CardHeader>
        <CardContent>
          {openFlags.length === 0 ? (
            <p className="text-sm text-muted-foreground">Нет открытых пометок.</p>
          ) : (
            <ul className="max-h-[28rem] space-y-2 overflow-y-auto">
              {openFlags.map((f) => (
                <li key={f.id} className="rounded-md border border-border p-3 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-primary">
                        <Link href={`/admin/products?q=${encodeURIComponent(f.sku)}`}>
                          {f.sku} · {f.title}
                        </Link>
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-amber-700">
                        {QUALITY_RULE_LABELS[f.rule] ?? f.rule}
                      </p>
                      <p className="mt-1 text-muted-foreground">{f.message}</p>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => resolve(f.id)}>
                      Проверено
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
