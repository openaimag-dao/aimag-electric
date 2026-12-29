"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Field, Input } from "@/components/admin/form-fields";
import { Button } from "@/components/ui/button";
import { saveReplyHours, saveStageSetting } from "@/server/actions/admin";
import type { ActionResult } from "@/server/actions/action-result";
import type { StageView } from "@/server/services/crm-deadline-service";

/** Runs an action from a form and reports how it ended. */
function useSave() {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  async function save(action: () => Promise<ActionResult>) {
    setBusy(true);
    try {
      const result = await action();
      if (result.ok) {
        toast.success("Сохранено");
        router.refresh();
      } else toast.error(Object.values(result.fieldErrors ?? {})[0] ?? result.error ?? "Ошибка");
    } catch {
      toast.error("Связь прервалась. Обновите страницу и проверьте результат.");
    } finally {
      setBusy(false);
    }
  }
  return { busy, save };
}

export function CrmSettings({
  stages,
  replyHours,
}: {
  stages: StageView[];
  replyHours: number | null;
}) {
  const { busy, save } = useSave();
  const [hours, setHours] = React.useState(replyHours?.toString() ?? "");
  return (
    <section className="space-y-6 rounded-xl border border-border bg-card p-6">
      <h2 className="font-display text-lg font-semibold text-primary">Настройка сроков</h2>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          save(() => saveReplyHours({ replyHours: hours }));
        }}
      >
        <Field label="Ответить на заявку за, рабочих часов" htmlFor="reply-hours">
          <Input
            id="reply-hours"
            type="number"
            min={1}
            max={90}
            value={hours}
            placeholder="сутки"
            onChange={(e) => setHours(e.target.value)}
          />
        </Field>
        <Button type="submit" variant="signal" disabled={busy}>
          Сохранить срок
        </Button>
      </form>
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Стадии сделок. Название видят только сотрудники. Вероятность подставляется при переносе
          карточки, если менеджер не указал свою. Пустая норма дней — без контроля.
        </p>
        {stages.map((s) => (
          <StageRow key={s.stage} stage={s} />
        ))}
      </div>
    </section>
  );
}

function StageRow({ stage }: { stage: StageView }) {
  const { busy, save } = useSave();
  const [label, setLabel] = React.useState(stage.label);
  const [probability, setProbability] = React.useState(stage.probability?.toString() ?? "");
  const [maxDays, setMaxDays] = React.useState(stage.maxDays?.toString() ?? "");
  const id = `stage-${stage.stage}`;
  return (
    <form
      aria-label={`Стадия ${stage.label}`}
      className="flex flex-wrap items-end gap-3 border-t border-border pt-4"
      onSubmit={(e) => {
        e.preventDefault();
        save(() => saveStageSetting({ stage: stage.stage, label, probability, maxDays }));
      }}
    >
      <Field label="Название" htmlFor={`${id}-label`} className="min-w-48 flex-1">
        <Input id={`${id}-label`} value={label} onChange={(e) => setLabel(e.target.value)} />
      </Field>
      <Field label="Вероятность, %" htmlFor={`${id}-probability`} className="w-32">
        <Input
          id={`${id}-probability`}
          type="number"
          min={0}
          max={100}
          value={probability}
          onChange={(e) => setProbability(e.target.value)}
        />
      </Field>
      {!["WON", "LOST"].includes(stage.stage) && (
        <Field label="Норма, дней" htmlFor={`${id}-days`} className="w-32">
          <Input
            id={`${id}-days`}
            type="number"
            min={0}
            max={365}
            value={maxDays}
            onChange={(e) => setMaxDays(e.target.value)}
          />
        </Field>
      )}
      <Button type="submit" variant="outline" disabled={busy}>
        Сохранить
      </Button>
    </form>
  );
}
