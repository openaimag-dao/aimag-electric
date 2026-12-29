"use client";

import * as React from "react";
import { X } from "lucide-react";
import { toast } from "sonner";

import { Field, Input, NativeSelect } from "@/components/admin/form-fields";
import { Button } from "@/components/ui/button";
import { removeMarginRule, saveMarginRule, saveVatRate } from "@/server/actions/admin";
import type { ActionResult } from "@/server/actions/action-result";

interface Rule {
  id: string;
  minPercent: number;
}
interface Vat {
  effectiveFrom: string;
  percent: number;
  weArePayer: boolean;
}

const DEFAULT = "default";

export function MarginSettings({
  rules,
  categories,
  vat,
  canEdit,
}: {
  rules: Rule[];
  categories: { id: string; label: string }[];
  vat: Vat[];
  canEdit: boolean;
}) {
  const [busy, setBusy] = React.useState(false);
  const [place, setPlace] = React.useState(DEFAULT);
  const [percent, setPercent] = React.useState("");
  const [rate, setRate] = React.useState({ effectiveFrom: "", percent: "", weArePayer: true });
  const title = new Map(categories.map((c) => [c.id, c.label]));
  const general = rules.find((r) => r.id === DEFAULT)?.minPercent ?? 0;

  async function run(action: () => Promise<ActionResult>, after?: () => void) {
    setBusy(true);
    try {
      const result = await action();
      if (result.ok) {
        toast.success("Сохранено");
        after?.();
      } else {
        toast.error(Object.values(result.fieldErrors ?? {})[0] ?? result.error ?? "Ошибка");
      }
    } catch {
      toast.error("Связь прервалась. Обновите страницу и проверьте результат.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-4 rounded-xl border border-border bg-card p-6">
        <div>
          <h2 className="font-display text-lg font-semibold text-primary">Минимальная маржа</h2>
          <p className="text-sm text-muted-foreground">
            Доля цены без НДС, которая остаётся после себестоимости. 0% — запрещены только цены ниже
            себестоимости.
          </p>
        </div>
        <ul className="divide-y divide-border text-sm">
          <li className="flex justify-between py-2">
            <span>Все товары</span>
            <span className="font-medium">{general}%</span>
          </li>
          {rules
            .filter((r) => r.id !== DEFAULT && title.has(r.id))
            .map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2">
                <span>{title.get(r.id)}</span>
                <span className="flex items-center gap-2 font-medium">
                  {r.minPercent}%
                  {canEdit && (
                    <button
                      type="button"
                      disabled={busy}
                      aria-label={`Убрать правило: ${title.get(r.id)}`}
                      className="text-muted-foreground hover:text-red-600"
                      onClick={() => run(() => removeMarginRule(r.id))}
                    >
                      <X className="size-4" />
                    </button>
                  )}
                </span>
              </li>
            ))}
        </ul>
        {canEdit && (
          <form
            className="grid items-end gap-3 sm:grid-cols-[1fr_7rem_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              run(
                () => saveMarginRule({ id: place, minPercent: percent }),
                () => setPercent("")
              );
            }}
          >
            <Field label="Для чего" htmlFor="margin-place">
              <NativeSelect
                id="margin-place"
                value={place}
                onChange={(e) => setPlace(e.target.value)}
              >
                <option value={DEFAULT}>Все товары</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label="Маржа, %" htmlFor="margin-percent">
              <Input
                id="margin-percent"
                type="number"
                step="0.01"
                value={percent}
                onChange={(e) => setPercent(e.target.value)}
              />
            </Field>
            <Button type="submit" variant="outline" disabled={busy || percent === ""}>
              Сохранить маржу
            </Button>
          </form>
        )}
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-card p-6">
        <div>
          <h2 className="font-display text-lg font-semibold text-primary">НДС</h2>
          <p className="text-sm text-muted-foreground">
            Применяется к расчёту маржи и к PDF коммерческих предложений по дате документа. Надписи
            «НДС 16%» на страницах сайта от этого не меняются.
          </p>
        </div>
        <ul className="divide-y divide-border text-sm">
          {vat.map((v) => (
            <li key={v.effectiveFrom} className="flex justify-between py-2">
              <span>с {v.effectiveFrom.split("-").reverse().join(".")}</span>
              <span className="font-medium">
                {v.weArePayer ? `${v.percent}%` : "мы не плательщики НДС"}
              </span>
            </li>
          ))}
        </ul>
        {canEdit && (
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              run(
                () => saveVatRate(rate),
                () => setRate({ effectiveFrom: "", percent: "", weArePayer: true })
              );
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Действует с" htmlFor="vat-from">
                <Input
                  id="vat-from"
                  type="date"
                  value={rate.effectiveFrom}
                  onChange={(e) => setRate({ ...rate, effectiveFrom: e.target.value })}
                />
              </Field>
              <Field label="Ставка, %" htmlFor="vat-percent">
                <Input
                  id="vat-percent"
                  type="number"
                  step="0.01"
                  value={rate.percent}
                  onChange={(e) => setRate({ ...rate, percent: e.target.value })}
                />
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={rate.weArePayer}
                onChange={(e) => setRate({ ...rate, weArePayer: e.target.checked })}
              />
              Наша компания — плательщик НДС
            </label>
            <Button
              type="submit"
              variant="outline"
              className="justify-self-start"
              disabled={busy || !rate.effectiveFrom || rate.percent === ""}
            >
              Сохранить НДС
            </Button>
          </form>
        )}
      </section>
    </div>
  );
}
